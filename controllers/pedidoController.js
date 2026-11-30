import * as XLSX from 'xlsx';
import Pedido from '../models/Pedido.js';
import Etiqueta from '../models/Etiqueta.js';

// GET /api/pedidos
export const obtenerPedidos = async (req, res) => {
  try {
    const { estatus, search } = req.query;
    const filtro = {};

    if (estatus && estatus !== 'todos') {
      filtro.estatus = estatus;
    }

    if (search) {
      const num = Number(search);
      filtro.$or = [
        { cliente: { $regex: search, $options: 'i' } },
        { producto: { $regex: search, $options: 'i' } },
        ...(isNaN(num) ? [] : [{ id_pedido: num }])
      ];
    }

    const pedidos = await Pedido.find(filtro).sort({ createdAt: -1, id_pedido: -1 });
    res.json(pedidos);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener pedidos', error: error.message });
  }
};

// GET /api/pedidos/:id
export const obtenerPedidoPorId = async (req, res) => {
  try {
    const pedido = await Pedido.findById(req.params.id);
    if (!pedido) {
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }
    res.json(pedido);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al buscar el pedido', error: error.message });
  }
};

// POST /api/pedidos/importar (Solo Admin)
export const importarPedidos = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ mensaje: 'No se recibió ningún archivo CSV o Excel' });
    }

    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const primeraHoja = workbook.SheetNames[0];
    const filasRaw = XLSX.utils.sheet_to_json(workbook.Sheets[primeraHoja], { defval: '' });

    if (!filasRaw.length) {
      return res.status(400).json({ mensaje: 'El archivo está vacío' });
    }

    const insertados = [];
    const omitidos = [];
    const errores = [];

    for (let i = 0; i < filasRaw.length; i++) {
      // Normalizar llaves a minúsculas y sin espacios extra
      const fila = {};
      for (const [key, val] of Object.entries(filasRaw[i])) {
        fila[key.trim().toLowerCase()] = val;
      }

      const id_pedido = Number(fila.id_pedido);
      const id_cliente = Number(fila.id_cliente || 0);
      const cliente = String(fila.cliente || '').trim();
      const producto = String(fila.producto || '').trim();
      const cantidad = Number(fila.cantidad);
      const piezas_por_caja = Number(fila.piezas_por_caja) || 50;

      if (!id_pedido || !cliente || !producto || !cantidad || cantidad <= 0) {
        errores.push({ fila: i + 2, motivo: 'Datos incompletos o inválidos', datos: fila });
        continue;
      }

      const existe = await Pedido.findOne({ id_pedido });
      if (existe) {
        omitidos.push({ id_pedido, motivo: 'El id_pedido ya existe en el sistema' });
        continue;
      }

      const numero_cajas = Math.ceil(cantidad / piezas_por_caja);

      const nuevoPedido = await Pedido.create({
        id_pedido,
        id_cliente,
        cliente,
        producto,
        cantidad,
        piezas_por_caja,
        numero_cajas,
        cajas_generadas: 0,
        estatus: 'no iniciada',
        porcentaje_avance: 0,
        ...(fila.fecha && !isNaN(Date.parse(fila.fecha)) && { fecha: new Date(fila.fecha) })
      });

      insertados.push(nuevoPedido);
    }

    res.status(201).json({
      mensaje: 'Proceso de importación finalizado',
      resumen: {
        total_filas: filasRaw.length,
        importados: insertados.length,
        omitidos: omitidos.length,
        errores: errores.length
      },
      insertados,
      omitidos,
      errores
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al procesar el archivo de pedidos', error: error.message });
  }
};

// DELETE /api/pedidos/:id (Solo Admin)
export const eliminarPedido = async (req, res) => {
  try {
    const pedido = await Pedido.findById(req.params.id);
    if (!pedido) {
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }

    const tieneEtiquetas = await Etiqueta.exists({ pedido: pedido._id });
    if (tieneEtiquetas) {
      return res.status(400).json({
        mensaje: 'No se puede eliminar un pedido que ya tiene etiquetas generadas'
      });
    }

    await pedido.deleteOne();
    res.json({ mensaje: 'Pedido eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al eliminar pedido', error: error.message });
  }
};