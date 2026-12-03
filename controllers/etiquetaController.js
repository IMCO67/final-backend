import * as XLSX from 'xlsx';
import mongoose from 'mongoose';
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

// Verifica si el empleado tiene permiso para modificar/eliminar una etiqueta
const puedeModificarEtiqueta = (empleado, etiqueta) => {
  if (empleado.rol === 'Administrador') return true;
  return (
    etiqueta.operador?.toString() === empleado._id.toString() &&
    etiqueta.turno === empleado.turno
  );
};

// GET /api/etiquetas

export const obtenerEtiquetas = async (req, res) => {
  try {
    const { pedido, id_pedido, turno, cliente, producto } = req.query;
    const filtro = {};

    // El operador solamente puede consultar sus etiquetas
    // del turno al que pertenece.
    if (req.empleado.rol !== 'Administrador') {
      filtro.operador = req.empleado._id;
      filtro.turno = req.empleado.turno;
    }

    if (pedido && mongoose.Types.ObjectId.isValid(pedido)) {
      filtro.pedido = pedido;
    }

    if (id_pedido) filtro.id_pedido = Number(id_pedido);
    if (turno && req.empleado.rol === 'Administrador') {
      filtro.turno = turno;
    }
    if (cliente) filtro.cliente = new RegExp(cliente, 'i');
    if (producto) filtro.producto = new RegExp(producto, 'i');

    const etiquetas = await Etiqueta.find(filtro)
      .populate('operador', 'numero_empleado nombre apellido turno rol')
      .populate('pedido', 'id_pedido estatus porcentaje_avance numero_cajas cajas_generadas')
      .sort({ createdAt: -1 });

    res.json(etiquetas);
  } catch (error) {
    res.status(500).json({
      mensaje: 'Error al obtener etiquetas',
      error: error.message
    });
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

// GET /api/etiquetas/reporte-turno (?formato=excel&fecha=YYYY-MM-DD)
export const obtenerReporteTurno = async (req, res) => {
  try {
    const { formato, fecha } = req.query;
    const filtro = {
      operador: req.empleado._id,
      turno: req.empleado.turno
    };

    if (fecha) {
      const inicio = new Date(`${fecha}T00:00:00.000Z`);
      const fin = new Date(`${fecha}T23:59:59.999Z`);
      if (!Number.isNaN(inicio.getTime())) {
        filtro.fecha = { $gte: inicio, $lte: fin };
      }
    }

    const etiquetas = await Etiqueta.find(filtro)
      .populate('pedido', 'id_pedido cliente producto cantidad numero_cajas cajas_generadas porcentaje_avance estatus')
      .sort({ fecha: -1 });

    // Agrupar pedidos únicos trabajados en el turno
    const pedidosMapa = new Map();
    let totalPiezas = 0;

    etiquetas.forEach((et) => {
      totalPiezas += et.piezas;
      if (et.pedido && !pedidosMapa.has(et.pedido._id.toString())) {
        pedidosMapa.set(et.pedido._id.toString(), {
          id_pedido: et.pedido.id_pedido,
          cliente: et.pedido.cliente,
          producto: et.pedido.producto,
          cajas_generadas: et.pedido.cajas_generadas,
          numero_cajas: et.pedido.numero_cajas,
          porcentaje_avance: et.pedido.porcentaje_avance,
          estatus: et.pedido.estatus
        });
      }
    });

    const avancePedidos = Array.from(pedidosMapa.values());

    if (formato === 'excel') {
      const filasEtiquetas = etiquetas.map((et) => ({
        'ID Etiqueta': et.id_etiqueta,
        'ID Pedido': et.id_pedido,
        Cliente: et.cliente,
        Producto: et.producto,
        Caja: et.caja,
        Piezas: et.piezas,
        Turno: et.turno,
        Fecha: new Date(et.fecha).toLocaleString('es-MX')
      }));

      const filasAvance = avancePedidos.map((p) => ({
        'ID Pedido': p.id_pedido,
        Cliente: p.cliente,
        Producto: p.producto,
        'Cajas Generadas': p.cajas_generadas,
        'Total Cajas': p.numero_cajas,
        'Avance (%)': `${p.porcentaje_avance}%`,
        Estatus: p.estatus
      }));

      const wb = XLSX.utils.book_new();
      const wsEtiquetas = XLSX.utils.json_to_sheet(
        filasEtiquetas.length ? filasEtiquetas : [{ Mensaje: 'Sin etiquetas en este turno' }]
      );
      const wsAvance = XLSX.utils.json_to_sheet(
        filasAvance.length ? filasAvance : [{ Mensaje: 'Sin pedidos trabajados en este turno' }]
      );

      XLSX.utils.book_append_sheet(wb, wsEtiquetas, 'Etiquetas del Turno');
      XLSX.utils.book_append_sheet(wb, wsAvance, 'Avance de Pedidos');

      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      const nombreArchivo = `reporte_turno_${req.empleado.numero_empleado}_${req.empleado.turno}.xlsx`;

      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      return res.send(buffer);
    }

    res.json({
      operador: {
        numero_empleado: req.empleado.numero_empleado,
        nombre: `${req.empleado.nombre} ${req.empleado.apellido}`,
        turno: req.empleado.turno
      },
      resumen: {
        total_etiquetas: etiquetas.length,
        total_piezas: totalPiezas,
        total_pedidos_trabajados: avancePedidos.length
      },
      avance_pedidos: avancePedidos,
      etiquetas
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al generar reporte de turno', error: error.message });
  }
};

// GET /api/etiquetas/exportar (Solo Admin - Descarga Excel)
export const exportarEtiquetasExcel = async (req, res) => {
  try {
    const { turno, id_pedido } = req.query;
    const filtro = {};
    if (turno) filtro.turno = turno;
    if (id_pedido) filtro.id_pedido = Number(id_pedido);

    const etiquetas = await Etiqueta.find(filtro)
      .populate('operador', 'numero_empleado nombre apellido')
      .sort({ fecha: -1 });

    const filas = etiquetas.map((et) => ({
      'ID Etiqueta': et.id_etiqueta,
      'ID Pedido': et.id_pedido,
      Cliente: et.cliente,
      Producto: et.producto,
      Caja: et.caja,
      Piezas: et.piezas,
      Operador: et.operador
        ? `${et.operador.numero_empleado} - ${et.operador.nombre} ${et.operador.apellido}`
        : 'N/A',
      Turno: et.turno,
      Fecha: new Date(et.fecha).toLocaleString('es-MX')
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(
      filas.length ? filas : [{ Mensaje: 'No hay etiquetas registradas' }]
    );
    XLSX.utils.book_append_sheet(wb, ws, 'Etiquetas');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename="etiquetas_bic.xlsx"');
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al exportar etiquetas a Excel', error: error.message });
  }
};

// GET /api/etiquetas/:id
export const obtenerEtiquetaPorId = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        mensaje: 'ID de etiqueta inválido'
      });
    }

    const etiqueta = await Etiqueta.findById(req.params.id)
      .populate('operador', 'numero_empleado nombre apellido turno rol')
      .populate('pedido', 'id_pedido estatus porcentaje_avance numero_cajas cajas_generadas');

    if (!etiqueta) {
      return res.status(404).json({
        mensaje: 'Etiqueta no encontrada'
      });
    }

    if (!puedeModificarEtiqueta(req.empleado, etiqueta)) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para consultar esta etiqueta'
      });
    }

    res.json(etiqueta);
  } catch (error) {
    res.status(500).json({
      mensaje: 'Error al obtener la etiqueta',
      error: error.message
    });
  }
};

// POST /api/etiquetas
export const crearEtiqueta = async (req, res) => {
  try {
    const { pedidoId, id_pedido, caja } = req.body;

    const pedido = pedidoId
      ? await Pedido.findById(pedidoId)
      : await Pedido.findOne({ id_pedido: Number(id_pedido) });

    if (!pedido) {
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }

    const etiquetasExistentes = await Etiqueta.find({ pedido: pedido._id }).select('caja piezas');
    const cajasOcupadas = new Set(etiquetasExistentes.map((e) => Number(e.caja)));

    if (cajasOcupadas.size >= pedido.numero_cajas) {
      return res.status(400).json({ mensaje: 'Este pedido ya tiene todas sus cajas etiquetadas' });
    }

    let numeroCaja = caja !== undefined && caja !== null && caja !== '' ? Number(caja) : null;
    if (numeroCaja === null) {
      for (let i = 1; i <= pedido.numero_cajas; i++) {
        if (!cajasOcupadas.has(i)) {
          numeroCaja = i;
          break;
        }
      }
    }

    if (!Number.isInteger(numeroCaja) || numeroCaja < 1 || numeroCaja > pedido.numero_cajas) {
      return res.status(400).json({
        mensaje: `El número de caja debe estar entre 1 y ${pedido.numero_cajas}`
      });
    }

    if (cajasOcupadas.has(numeroCaja)) {
      return res.status(400).json({
        mensaje: `La caja ${numeroCaja} del pedido ${pedido.id_pedido} ya tiene etiqueta generada`
      });
    }

    const piezasPorCaja = Number(pedido.piezas_por_caja);
    const cantidadPedido = Number(pedido.cantidad);

    if (!Number.isFinite(piezasPorCaja) || piezasPorCaja <= 0 || !Number.isFinite(cantidadPedido) || cantidadPedido <= 0) {
      return res.status(400).json({ mensaje: 'El pedido no tiene una cantidad o capacidad de caja válida' });
    }

    // La cantidad se calcula según el número de caja; el frontend no puede modificarla.
    const piezasFinales = Math.min(piezasPorCaja, cantidadPedido - ((numeroCaja - 1) * piezasPorCaja));

    if (piezasFinales <= 0) {
      return res.status(400).json({ mensaje: 'No quedan piezas por asignar a esta caja' });
    }

    const totalPiezasExistentes = etiquetasExistentes.reduce((total, etiqueta) => total + Number(etiqueta.piezas || 0), 0);
    if (totalPiezasExistentes + piezasFinales > cantidadPedido) {
      return res.status(400).json({ mensaje: 'La cantidad de piezas etiquetadas superaría la cantidad total del pedido' });
    }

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
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        mensaje: 'ID de etiqueta inválido'
      });
    }

    const { motivo } = req.body || {};

    const etiqueta = await Etiqueta.findById(req.params.id)
      .populate('operador', 'numero_empleado nombre apellido turno rol');

    if (!etiqueta) {
      return res.status(404).json({
        mensaje: 'Etiqueta no encontrada'
      });
    }

    if (!puedeModificarEtiqueta(req.empleado, etiqueta)) {
      return res.status(403).json({
        mensaje: 'No tienes permiso para reimprimir esta etiqueta'
      });
    }

    await AuditoriaEtiqueta.create({
      etiqueta: etiqueta._id,
      id_etiqueta: etiqueta.id_etiqueta,
      accion: 'reimpresion',
      empleado: req.empleado._id,
      detalles: motivo?.trim() ||
        `Reimpresión solicitada por ${req.empleado.nombre} ${req.empleado.apellido}`
    });

    res.json({
      mensaje: 'Reimpresión registrada en bitácora',
      etiqueta
    });
  } catch (error) {
    res.status(500).json({
      mensaje: 'Error al registrar reimpresión',
      error: error.message
    });
  }
};

// PUT /api/etiquetas/:id (Admin: cualquiera | Operador: solo las suyas del turno actual)
export const actualizarEtiqueta = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'ID de etiqueta inválido' });
    }

    const { pedidoId, id_pedido, cliente, producto, piezas, turno, detalles } = req.body;

    const etiqueta = await Etiqueta.findById(req.params.id);
    if (!etiqueta) {
      return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
    }

    if (!puedeModificarEtiqueta(req.empleado, etiqueta)) {
      return res.status(403).json({
        mensaje: 'Solo puedes editar etiquetas generadas por ti en tu turno actual'
      });
    }

    const cambios = [];
    const pedidoAnteriorId = etiqueta.pedido.toString();
    let cambioDePedido = false;

    // Si se solicita cambiar de pedido (por pedidoId o id_pedido)
    if (pedidoId || id_pedido !== undefined) {
      const nuevoPedido = pedidoId
        ? await Pedido.findById(pedidoId)
        : await Pedido.findOne({ id_pedido: Number(id_pedido) });

      if (!nuevoPedido) {
        return res.status(404).json({ mensaje: 'El nuevo pedido especificado no existe' });
      }

      if (nuevoPedido._id.toString() !== pedidoAnteriorId) {
        const etiquetasDestino = await Etiqueta.find({ pedido: nuevoPedido._id }).select('caja');
        const cajasOcupadas = new Set(etiquetasDestino.map((e) => e.caja));

        if (cajasOcupadas.size >= nuevoPedido.numero_cajas) {
          return res.status(400).json({
            mensaje: `El pedido ${nuevoPedido.id_pedido} ya tiene todas sus cajas completas`
          });
        }

        // Si el número de caja actual ya está ocupado o excede el total en el nuevo pedido, reasignar
        if (cajasOcupadas.has(etiqueta.caja) || etiqueta.caja > nuevoPedido.numero_cajas) {
          for (let i = 1; i <= nuevoPedido.numero_cajas; i++) {
            if (!cajasOcupadas.has(i)) {
              cambios.push(`caja: ${etiqueta.caja} -> ${i}`);
              etiqueta.caja = i;
              break;
            }
          }
        }

        cambios.push(`pedido: ${etiqueta.id_pedido} -> ${nuevoPedido.id_pedido}`);
        etiqueta.pedido = nuevoPedido._id;
        etiqueta.id_pedido = nuevoPedido.id_pedido;

        // Si no se enviaron cliente/producto explícitos, heredar del nuevo pedido
        if (!cliente && nuevoPedido.cliente !== etiqueta.cliente) {
          cambios.push(`cliente: ${etiqueta.cliente} -> ${nuevoPedido.cliente}`);
          etiqueta.cliente = nuevoPedido.cliente;
        }
        if (!producto && nuevoPedido.producto !== etiqueta.producto) {
          cambios.push(`producto: ${etiqueta.producto} -> ${nuevoPedido.producto}`);
          etiqueta.producto = nuevoPedido.producto;
        }

        cambioDePedido = true;
      }
    }

    if (cliente && cliente.trim() !== etiqueta.cliente) {
      cambios.push(`cliente: ${etiqueta.cliente} -> ${cliente.trim()}`);
      etiqueta.cliente = cliente.trim();
    }
    if (producto && producto.trim() !== etiqueta.producto) {
      cambios.push(`producto: ${etiqueta.producto} -> ${producto.trim()}`);
      etiqueta.producto = producto.trim();
    }

    if (piezas !== undefined && Number(piezas) !== etiqueta.piezas) {
      const nuevasPiezas = Number(piezas);
      const pedidoDeEtiqueta = await Pedido.findById(etiqueta.pedido);

      if (!Number.isInteger(nuevasPiezas) || nuevasPiezas <= 0) {
        return res.status(400).json({ mensaje: 'Las piezas deben ser un número entero mayor a 0' });
      }

      if (!pedidoDeEtiqueta || nuevasPiezas > Number(pedidoDeEtiqueta.piezas_por_caja)) {
        return res.status(400).json({ mensaje: 'Las piezas no pueden superar la capacidad por caja' });
      }

      const otrasEtiquetas = await Etiqueta.find({
        pedido: etiqueta.pedido,
        _id: { $ne: etiqueta._id }
      }).select('piezas');

      const piezasDeOtrasEtiquetas = otrasEtiquetas.reduce(
        (total, item) => total + Number(item.piezas || 0),
        0
      );

      if (piezasDeOtrasEtiquetas + nuevasPiezas > Number(pedidoDeEtiqueta.cantidad)) {
        return res.status(400).json({ mensaje: 'La cantidad de piezas etiquetadas superaría la cantidad total del pedido' });
      }

      cambios.push(`piezas: ${etiqueta.piezas} -> ${nuevasPiezas}`);
      etiqueta.piezas = nuevasPiezas;
    }

    if (turno && turno !== etiqueta.turno && req.empleado.rol === 'Administrador') {
      cambios.push(`turno: ${etiqueta.turno} -> ${turno}`);
      etiqueta.turno = turno;
    }

    await etiqueta.save();

    // Si cambió de pedido, recalcular el avance en ambos pedidos
    if (cambioDePedido) {
      await actualizarAvancePedido(pedidoAnteriorId);
      await actualizarAvancePedido(etiqueta.pedido);
    }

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

// DELETE /api/etiquetas/:id (Admin: cualquiera | Operador: solo las suyas del turno actual)
export const eliminarEtiqueta = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ mensaje: 'ID de etiqueta inválido' });
    }

    const { motivo } = req.body || {};

    const etiqueta = await Etiqueta.findById(req.params.id);
    if (!etiqueta) {
      return res.status(404).json({ mensaje: 'Etiqueta no encontrada' });
    }

    if (!puedeModificarEtiqueta(req.empleado, etiqueta)) {
      return res.status(403).json({
        mensaje: 'Solo puedes eliminar etiquetas generadas por ti en tu turno actual'
      });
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