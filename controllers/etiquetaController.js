import Etiqueta from '../models/Etiqueta.js';
import Pedido from '../models/Pedido.js';
import AuditoriaEtiqueta from '../models/AuditoriaEtiqueta.js';

// Recalcula cajas_generadas, porcentaje_avance y estatus del pedido
const actualizarAvancePedido = async (pedidoId) => {
  const pedido = await Pedido.findById(pedidoId);
  if (!pedido) return null;

  const cajasGeneradas = await Etiqueta.countDocuments({ pedido: pedido._id });
  const porcentaje = Math.min(100, Math.round((cajasGeneradas / pedido.numero_cajas) * 100));

  let estatus = 'no iniciada';
  if (cajasGeneradas >= pedido.numero_cajas) {
    estatus = 'terminado';
  } else if (cajasGeneradas > 0) {
    estatus = 'progreso';
  }

  pedido.cajas_generadas = cajasGeneradas;
  pedido.porcentaje_avance = porcentaje;
  pedido.estatus = estatus;
  await pedido.save();

  return pedido;
};

// Genera un id_etiqueta consecutivo sin reutilizar IDs eliminados
const obtenerSiguienteIdEtiqueta = async () => {
  const ultimaEtiqueta = await Etiqueta.findOne().sort({ id_etiqueta: -1 }).select('id_etiqueta');
  const ultimaAuditoria = await AuditoriaEtiqueta.findOne().sort({ id_etiqueta: -1 }).select('id_etiqueta');

  const maxActual = Math.max(
    ultimaEtiqueta?.id_etiqueta || 1000,
    ultimaAuditoria?.id_etiqueta || 1000
  );

  return maxActual + 1;
};

// GET /api/etiquetas
export const obtenerEtiquetas = async (req, res) => {
  try {
    const { pedido, id_pedido, turno } = req.query;
    const filtro = {};

    if (pedido) filtro.pedido = pedido;
    if (id_pedido) filtro.id_pedido = Number(id_pedido);
    if (turno) filtro.turno = turno;

    const etiquetas = await Etiqueta.find(filtro)
      .populate('operador', 'numero_empleado nombre apellido turno rol')
      .populate('pedido', 'id_pedido estatus porcentaje_avance numero_cajas cajas_generadas')
      .sort({ createdAt: -1 });

    res.json(etiquetas);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener etiquetas', error: error.message });
  }
};

// GET /api/etiquetas/auditoria (Solo Admin)
export const obtenerAuditoria = async (req, res) => {
  try {
    const { accion, id_etiqueta } = req.query;
    const filtro = {};

    if (accion) filtro.accion = accion;
    if (id_etiqueta) filtro.id_etiqueta = Number(id_etiqueta);

    const historial = await AuditoriaEtiqueta.find(filtro)
      .populate('empleado', 'numero_empleado nombre apellido rol')
      .populate('etiqueta', 'id_etiqueta id_pedido caja piezas cliente producto')
      .sort({ fecha: -1 });

    res.json(historial);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener bitácora de auditoría', error: error.message });
  }
};

// GET /api/etiquetas/:id
export const obtenerEtiquetaPorId = async (req, res) => {
  try {
    const etiqueta = await Etiqueta.findById(req.params.id)
      .populate('operador', 'numero_empleado nombre apellido turno rol')
      .populate('pedido', 'id_pedido estatus porcentaje_avance numero_cajas cajas_generadas');

    if (!etiqueta) {
      return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
    }

    res.json(etiqueta);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener la etiqueta', error: error.message });
  }
};

// POST /api/etiquetas
export const crearEtiqueta = async (req, res) => {
  try {
    const { pedidoId, id_pedido, caja, piezas } = req.body;

    // Permite buscar el pedido por _id de Mongo o por su id_pedido numérico
    const pedido = pedidoId
      ? await Pedido.findById(pedidoId)
      : await Pedido.findOne({ id_pedido: Number(id_pedido) });

    if (!pedido) {
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }

    const etiquetasExistentes = await Etiqueta.find({ pedido: pedido._id }).select('caja');
    const cajasOcupadas = new Set(etiquetasExistentes.map((e) => e.caja));

    if (cajasOcupadas.size >= pedido.numero_cajas) {
      return res.status(400).json({ mensaje: 'Este pedido ya tiene todas sus cajas etiquetadas' });
    }

    // Si no se especifica caja, asigna la primera caja disponible (1..numero_cajas)
    let numeroCaja = caja ? Number(caja) : null;
    if (!numeroCaja) {
      for (let i = 1; i <= pedido.numero_cajas; i++) {
        if (!cajasOcupadas.has(i)) {
          numeroCaja = i;
          break;
        }
      }
    }

    if (numeroCaja < 1 || numeroCaja > pedido.numero_cajas) {
      return res.status(400).json({
        mensaje: `El número de caja debe estar entre 1 y ${pedido.numero_cajas}`
      });
    }

    if (cajasOcupadas.has(numeroCaja)) {
      return res.status(400).json({
        mensaje: `La caja ${numeroCaja} del pedido ${pedido.id_pedido} ya tiene etiqueta generada`
      });
    }

    // Calcula piezas por defecto (si es la última caja y hay residuo, asigna el residuo)
    const residuo = pedido.cantidad % pedido.piezas_por_caja;
    const piezasDefault =
      numeroCaja === pedido.numero_cajas && residuo !== 0 ? residuo : pedido.piezas_por_caja;

    const piezasFinales = piezas ? Number(piezas) : piezasDefault;
    const id_etiqueta = await obtenerSiguienteIdEtiqueta();

    const nuevaEtiqueta = await Etiqueta.create({
      id_etiqueta,
      pedido: pedido._id,
      id_pedido: pedido.id_pedido,
      cliente: pedido.cliente,
      producto: pedido.producto,
      caja: numeroCaja,
      piezas: piezasFinales,
      operador: req.empleado._id,
      turno: req.empleado.turno
    });

    const pedidoActualizado = await actualizarAvancePedido(pedido._id);

    await AuditoriaEtiqueta.create({
      etiqueta: nuevaEtiqueta._id,
      id_etiqueta: nuevaEtiqueta.id_etiqueta,
      accion: 'creacion',
      empleado: req.empleado._id,
      detalles: `Etiqueta creada para pedido ${pedido.id_pedido}, caja ${numeroCaja}/${pedido.numero_cajas} (${piezasFinales} pzas)`
    });

    const etiquetaCompleta = await Etiqueta.findById(nuevaEtiqueta._id)
      .populate('operador', 'numero_empleado nombre apellido turno rol');

    res.status(201).json({
      mensaje: 'Etiqueta generada correctamente',
      etiqueta: etiquetaCompleta,
      pedido: pedidoActualizado
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al generar etiqueta', error: error.message });
  }
};

// POST /api/etiquetas/:id/reimprimir
export const reimprimirEtiqueta = async (req, res) => {
  try {
    const { motivo } = req.body || {};

    const etiqueta = await Etiqueta.findById(req.params.id)
      .populate('operador', 'numero_empleado nombre apellido turno rol');

    if (!etiqueta) {
      return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
    }

    await AuditoriaEtiqueta.create({
      etiqueta: etiqueta._id,
      id_etiqueta: etiqueta.id_etiqueta,
      accion: 'reimpresion',
      empleado: req.empleado._id,
      detalles: motivo?.trim() || `Reimpresión solicitada por ${req.empleado.nombre} ${req.empleado.apellido}`
    });

    res.json({
      mensaje: 'Reimpresión registrada en bitácora',
      etiqueta
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al registrar reimpresión', error: error.message });
  }
};

// PUT /api/etiquetas/:id (Solo Admin)
export const actualizarEtiqueta = async (req, res) => {
  try {
    const { piezas, turno, detalles } = req.body;

    const etiqueta = await Etiqueta.findById(req.params.id);
    if (!etiqueta) {
      return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
    }

    const cambios = [];
    if (piezas !== undefined && Number(piezas) !== etiqueta.piezas) {
      cambios.push(`piezas: ${etiqueta.piezas} -> ${Number(piezas)}`);
      etiqueta.piezas = Number(piezas);
    }
    if (turno && turno !== etiqueta.turno) {
      cambios.push(`turno: ${etiqueta.turno} -> ${turno}`);
      etiqueta.turno = turno;
    }

    await etiqueta.save();

    await AuditoriaEtiqueta.create({
      etiqueta: etiqueta._id,
      id_etiqueta: etiqueta.id_etiqueta,
      accion: 'edicion',
      empleado: req.empleado._id,
      detalles: detalles?.trim() || (cambios.length ? `Cambios: ${cambios.join(', ')}` : 'Edición de etiqueta')
    });

    res.json({
      mensaje: 'Etiqueta actualizada correctamente',
      etiqueta
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al actualizar etiqueta', error: error.message });
  }
};

// DELETE /api/etiquetas/:id (Solo Admin)
export const eliminarEtiqueta = async (req, res) => {
  try {
    const { motivo } = req.body || {};

    const etiqueta = await Etiqueta.findById(req.params.id);
    if (!etiqueta) {
      return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
    }

    const pedidoId = etiqueta.pedido;
    const idEtiquetaNum = etiqueta.id_etiqueta;
    const infoCaja = `Pedido ${etiqueta.id_pedido}, caja ${etiqueta.caja}`;

    await etiqueta.deleteOne();
    const pedidoActualizado = await actualizarAvancePedido(pedidoId);

    await AuditoriaEtiqueta.create({
      etiqueta: null,
      id_etiqueta: idEtiquetaNum,
      accion: 'eliminacion',
      empleado: req.empleado._id,
      detalles: motivo?.trim() || `Etiqueta eliminada (${infoCaja})`
    });

    res.json({
      mensaje: 'Etiqueta eliminada y avance del pedido actualizado',
      pedido: pedidoActualizado
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al eliminar etiqueta', error: error.message });
  }
};