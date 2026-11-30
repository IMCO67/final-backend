import Pedido from '../models/Pedido.js';
import Etiqueta from '../models/Etiqueta.js';
import Empleado from '../models/Empleado.js';
import AuditoriaEtiqueta from '../models/AuditoriaEtiqueta.js';

// GET /api/dashboard (Solo Admin)
export const obtenerResumenDashboard = async (req, res) => {
  try {
    const [
      totalPedidos,
      totalEtiquetas,
      totalEmpleados,
      pedidosPorEstatus,
      etiquetasPorTurno,
      etiquetasPorOperador,
      reimpresiones,
      actividadReciente
    ] = await Promise.all([
      Pedido.countDocuments(),
      Etiqueta.countDocuments(),
      Empleado.countDocuments(),

      // Pedidos agrupados por estatus
      Pedido.aggregate([
        { $group: { _id: '$estatus', total: { $sum: 1 } } }
      ]),

      // Etiquetas agrupadas por turno
      Etiqueta.aggregate([
        { $group: { _id: '$turno', total: { $sum: 1 }, piezas: { $sum: '$piezas' } } }
      ]),

      // Productividad por operador (Top 10)
      Etiqueta.aggregate([
        { $group: { _id: '$operador', total_etiquetas: { $sum: 1 }, total_piezas: { $sum: '$piezas' } } },
        { $sort: { total_etiquetas: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'empleados',
            localField: '_id',
            foreignField: '_id',
            as: 'operadorInfo'
          }
        },
        { $unwind: { path: '$operadorInfo', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            operador_id: '$_id',
            numero_empleado: '$operadorInfo.numero_empleado',
            nombre: {
              $concat: [
                { $ifNull: ['$operadorInfo.nombre', 'Desconocido'] },
                ' ',
                { $ifNull: ['$operadorInfo.apellido', ''] }
              ]
            },
            turno: '$operadorInfo.turno',
            total_etiquetas: 1,
            total_piezas: 1
          }
        }
      ]),

      // Total de reimpresiones registradas
      AuditoriaEtiqueta.countDocuments({ accion: 'reimpresion' }),

      // Últimos 10 movimientos de auditoría
      AuditoriaEtiqueta.find()
        .populate('empleado', 'numero_empleado nombre apellido rol')
        .sort({ fecha: -1 })
        .limit(10)
    ]);

    // Normalizar estatus para que siempre existan los 3 valores en el frontend
    const estatusMapa = {
      'no iniciada': 0,
      progreso: 0,
      terminado: 0
    };
    pedidosPorEstatus.forEach((item) => {
      if (item._id in estatusMapa) {
        estatusMapa[item._id] = item.total;
      }
    });

    // Normalizar turnos
    const turnosMapa = {
      Matutino: { total: 0, piezas: 0 },
      Vespertino: { total: 0, piezas: 0 },
      Nocturno: { total: 0, piezas: 0 }
    };
    etiquetasPorTurno.forEach((item) => {
      if (item._id in turnosMapa) {
        turnosMapa[item._id] = { total: item.total, piezas: item.piezas };
      }
    });

    res.json({
      kpis: {
        total_pedidos: totalPedidos,
        pedidos_no_iniciados: estatusMapa['no iniciada'],
        pedidos_en_progreso: estatusMapa.progreso,
        pedidos_terminados: estatusMapa.terminado,
        total_etiquetas: totalEtiquetas,
        total_reimpresiones: reimpresiones,
        total_empleados: totalEmpleados
      },
      graficas: {
        pedidos_por_estatus: Object.entries(estatusMapa).map(([estatus, total]) => ({
          estatus,
          total
        })),
        etiquetas_por_turno: Object.entries(turnosMapa).map(([turno, datos]) => ({
          turno,
          total: datos.total,
          piezas: datos.piezas
        })),
        etiquetas_por_operador: etiquetasPorOperador
      },
      actividad_reciente: actividadReciente
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al generar métricas del dashboard', error: error.message });
  }
};