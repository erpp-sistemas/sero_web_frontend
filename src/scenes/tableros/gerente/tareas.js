// S08-b: las cosas de "Qué hacer esta semana", desde lo mismo que muestran las demás secciones (hasta 5, en orden de lo que cuesta no hacerlas).
import { fecha, nombreMes, numero, pesos, plural } from './comun'

const suma = (lista, f) => lista.reduce((s, x) => s + f(x), 0)

export const tareasDe = ({ resumen, gente, territorio, evidencia, enlaces, abrirLista, verGente }) => {
	const t = []
	if (resumen) {
		const meses = resumen.por_mes.filter((m) => m.focos.incompletos.n > 0)
		const n = suma(meses, (m) => m.focos.incompletos.n)
		if (n) {
			t.push({
				clave: 'incompletos',
				titulo: `Completa la evidencia de ${plural(n, 'pago válido', 'pagos válidos')}`,
				detalle: `Ya pagaron, pero les falta una foto o la ubicación: así no sale su ficha.${resumen.ve_dinero ? ` Suman ${pesos(suma(meses, (m) => m.focos.incompletos.monto))}.` : ''}`,
				acciones: enlaces.beta ? meses.slice(-3).reverse().map((m) => ({ texto: `${nombreMes(m.mes).charAt(0).toUpperCase()}${nombreMes(m.mes).slice(1)} (${numero(m.focos.incompletos.n)})`, hacer: () => enlaces.beta(m.mes, 'incompletos') })) : [],
			})
		}
	}
	if (territorio) {
		const s = territorio.total.semanas['7']
		if (s?.cuentas) {
			const primera = [...territorio.colonias].sort((a, b) => (b.por_semana?.['7'] ?? 0) - (a.por_semana?.['7'] ?? 0))[0]
			const enPrimera = primera?.por_semana?.['7'] ?? 0
			t.push({
				clave: 'por_vencer',
				titulo: `Vuelve a visitar ${plural(s.cuentas, 'cuenta que vence', 'cuentas que vencen')} esta semana`,
				detalle: `En 7 días su última visita deja de contar y, si pagan, el pago ya no es válido.${territorio.ve_dinero ? ` Adeudan ${pesos(s.adeudo)}.` : ''}${enPrimera ? ` Empieza por ${primera.colonia} (${numero(enPrimera)}).` : ''}`,
				acciones: [{ texto: 'Ver las cuentas', hacer: () => abrirLista({ semana: '7' }) }, ...(enPrimera ? [{ texto: 'Ver la colonia', hacer: () => abrirLista({ colonia: primera.colonia, semana: '7' }) }] : [])],
			})
		}
	}
	if (gente) {
		const g = gente.gestores.filter((x) => x.grupo === 'atencion')
		if (g.length) {
			t.push({
				clave: 'gente',
				titulo: `Habla con ${plural(g.length, 'gestor', 'gestores')}`,
				detalle: `${g.slice(0, 2).map((x) => `${x.nombre}: ${x.atencion[0].charAt(0).toLowerCase()}${x.atencion[0].slice(1)}`).join('. ')}.${g.length > 2 ? ` Y ${numero(g.length - 2)} más.` : ''}`,
				acciones: [{ texto: 'Ver quiénes y por qué', hacer: () => verGente('atencion') }],
			})
		}
	}
	if (territorio) {
		const c = [...territorio.colonias].filter((x) => x.gris >= territorio.colonia_chica).sort((a, b) => (territorio.ve_dinero ? b.adeudo_gris - a.adeudo_gris : b.gris - a.gris))[0]
		if (c) {
			t.push({
				clave: 'nunca',
				titulo: `Manda a alguien a ${c.colonia}`,
				detalle: `${plural(c.gris, 'cuenta nunca visitada', 'cuentas nunca visitadas')}${territorio.ve_dinero ? `, que deben ${pesos(c.adeudo_gris)}: es la colonia con más adeudo sin visitar` : ': es la colonia con más cuentas sin visitar'}.`,
				acciones: [{ texto: 'Ver las cuentas', hacer: () => abrirLista({ colonia: c.colonia, color: 'gris' }) }],
			})
		}
	}
	if (resumen && !resumen.pagos.pagos) {
		t.push({
			clave: 'pagos',
			titulo: `Pide los pagos de ${nombreMes(resumen.periodo.mes_hasta)}`,
			detalle: `Aún no hay pagos cargados del periodo.${resumen.pagos.ultimo_pago ? ` El último cargado es del ${fecha(resumen.pagos.ultimo_pago)}.` : ''}`,
			acciones: [],
		})
	} else if (evidencia?.incompletas) {
		t.push({
			clave: 'evidencia',
			titulo: `Completa ${plural(evidencia.incompletas, 'visita', 'visitas')} del periodo`,
			detalle: 'Les falta una foto o la ubicación. Si esas cuentas pagan, su ficha no va a salir.',
			acciones: enlaces.desempeno ? [{ texto: 'Ver por gestor', hacer: () => enlaces.desempeno('incompletas') }] : [],
		})
	}
	return t.slice(0, 5)
}
