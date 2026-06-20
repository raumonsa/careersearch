import { Users } from '../../models/users/users.js'
import { sequelize } from '../../util/database.js'
import { QueryTypes } from 'sequelize'

export const getAdminStats = async (req, res) => {
  const { email } = req.params

  try {
    const requestor = await Users.findOne({ where: { email }, attributes: ['user_rol'] })
    if (!requestor || requestor.user_rol !== 1) {
      return res.status(403).json({ success: false, message: 'Acceso no autorizado' })
    }

    const mesActual = `YEAR(createdAt) = YEAR(GETDATE()) AND MONTH(createdAt) = MONTH(GETDATE())`

    const [kpiRows, planRows, mesesRows, regionesRows] = await Promise.all([

      sequelize.query(`
        SELECT
          COUNT(*)                                                                AS total_usuarios,
          SUM(CASE WHEN plan_rol = 'premium' THEN 1 ELSE 0 END)                  AS usuarios_premium,
          SUM(CASE WHEN ${mesActual} THEN 1 ELSE 0 END)                          AS nuevos_este_mes,
          ISNULL(SUM(chat_mensajes_usados), 0)                                   AS total_mensajes_sofia
        FROM cs.usuarios_registrados
      `, { type: QueryTypes.SELECT }),

      sequelize.query(`
        SELECT
          CASE WHEN plan_rol = 'premium' THEN 'Premium' ELSE 'Free' END AS tipo_plan,
          COUNT(*) AS cantidad
        FROM cs.usuarios_registrados
        GROUP BY CASE WHEN plan_rol = 'premium' THEN 'Premium' ELSE 'Free' END
      `, { type: QueryTypes.SELECT }),

      sequelize.query(`
        SELECT
          CAST(YEAR(createdAt) AS VARCHAR) + '-' +
            RIGHT('0' + CAST(MONTH(createdAt) AS VARCHAR), 2) AS mes,
          COUNT(*) AS cantidad
        FROM cs.usuarios_registrados
        WHERE createdAt >= DATEADD(MONTH, -11,
          CAST(CAST(YEAR(GETDATE()) AS VARCHAR) + '-' + CAST(MONTH(GETDATE()) AS VARCHAR) + '-01' AS DATE))
        GROUP BY YEAR(createdAt), MONTH(createdAt)
        ORDER BY YEAR(createdAt), MONTH(createdAt)
      `, { type: QueryTypes.SELECT }),

      sequelize.query(`
        SELECT TOP 8
          zr.nombre_region AS region,
          COUNT(*) AS cantidad
        FROM cs.usuarios_registrados u
        INNER JOIN (
          SELECT DISTINCT id_region, nombre_region FROM cs.zona_geografica
        ) zr ON u.id_region = zr.id_region
        WHERE u.id_region IS NOT NULL
        GROUP BY zr.nombre_region
        ORDER BY cantidad DESC
      `, { type: QueryTypes.SELECT })
    ])

    const kpi = kpiRows[0]
    const total   = Number(kpi.total_usuarios)   || 0
    const premium = Number(kpi.usuarios_premium)  || 0

    res.json({
      success: true,
      data: {
        kpis: {
          total_usuarios:       total,
          usuarios_premium:     premium,
          tasa_conversion:      total > 0 ? +((premium / total) * 100).toFixed(1) : 0,
          ingresos_estimados:   premium * 4990,
          nuevos_este_mes:      Number(kpi.nuevos_este_mes)      || 0,
          total_mensajes_sofia: Number(kpi.total_mensajes_sofia) || 0
        },
        plan_distribucion: planRows,
        registros_por_mes: mesesRows,
        top_regiones:      regionesRows.filter(r => r.region)
      }
    })
  } catch (error) {
    console.error('Error admin stats:', error.message)
    res.status(500).json({ success: false, message: 'Error al obtener estadísticas' })
  }
}
