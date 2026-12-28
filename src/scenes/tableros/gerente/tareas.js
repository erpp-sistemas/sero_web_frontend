// S08-b: las cosas de "Qué hacer esta semana" (territorio = siempre el semáforo de HOY, aunque abajo se vea otra fecha), desde lo mismo que muestran las demás secciones (hasta 5, en orden de lo que cuesta no hacerlas).
import { fecha, nombreMes, numero, pesos, plural } from './comun'

const suma = (lista, f) => lista.reduce((s, x) => s + f(x), 0)

export const tareasDe = ({ resumen, gente, territorio, evidencia, enlaces, abrirLista, verGente, verVisitas }) => {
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
		const s = { cuentas: territorio.total.rojo, adeudo: territorio.total.adeudo_rojo }
		if (s.cuentas) {
			const primera = [...territorio.colonias].sort((a, b) => b.rojo - a.rojo)[0]
			const enPrimera = primera?.rojo ?? 0
			t.push({
				clave: 'por_vencer',
				titulo: `Vuelve a visitar ${plural(s.cuentas, 'cuenta que vence', 'cuentas que vencen')} esta semana`,
				detalle: `En 7 días o menos su última visita deja de contar y, si pagan, el pago ya no es válido.${s.adeudo !== null ? ` Adeudan ${pesos(s.adeudo)}.` : ''}${enPrimera ? ` Empieza por ${primera.colonia} (${numero(enPrimera)}).` : ''}`,
				acciones: [{ texto: 'Ver las cuentas', hacer: () => abrirLista({ color: 'rojo', hoy: true }) }, ...(enPrimera ? [{ texto: 'Ver la colonia', hacer: () => abrirLista({ colonia: primera.colonia, color: 'rojo', hoy: true }) }] : [])],
			})
		}
	}
	if (gente) {
		const g = gente.gestores.filter((x) => x.grupo === 'atencion')
		if (g.length) {
			const resto = g.length > 2 ? ` Y ${numero(g.length - 2)} más.` : ''
			t.push({
				clave: 'gente',
				titulo: `Habla con ${plural(g.length, 'gestor', 'gestores')}`,
				detalle: `${g.slice(0, 2).map((x) => `${x.nombre}: ${x.atencion[0].charAt(0).toLowerCase()}${x.atencion[0].slice(1)}`).join('. ')}.${resto}`,
				acciones: [{ texto: 'Ver quiénes y por qué', hacer: () => verGente('atencion') }],
			})
		}
	}
	if (territorio) {
		const c = [...territorio.colonias].filter((x) => x.negro >= territorio.colonia_chica).sort((a, b) => b.adeudo_negro - a.adeudo_negro || b.negro - a.negro)[0]
		if (c) {
			t.push({
				clave: 'nunca',
				titulo: `Manda a alguien a ${c.colonia}`,
				detalle: `${plural(c.negro, 'cuenta sin gestión', 'cuentas sin gestión')}${c.adeudo_negro !== null ? `, que deben ${pesos(c.adeudo_negro)}: es la colonia con más adeudo sin visitar` : ': es la colonia con más cuentas sin visitar'}.`,
				acciones: [{ texto: 'Ver las cuentas', hacer: () => abrirLista({ colonia: c.colonia, color: 'negro', hoy: true }) }],
			})
		}
	}
	// Lo que falta cargar a hoy, sin importar el periodo elegido: la misma regla que el foco del Tablero de Dirección (la calcula el servidor).
	const faltan = resumen?.pagos.faltan
	if (faltan) {
		const { desde, hasta, ultimo_pago: ultimo } = faltan
		t.push({
			clave: 'pagos',
			titulo: `Pide los pagos ${desde && desde < hasta ? `desde ${nombreMes(desde, desde.slice(0, 4) !== hasta.slice(0, 4))}` : `de ${nombreMes(hasta)}`}`,
			detalle: ultimo ? `No hay pagos cargados después del ${fecha(ultimo)}.` : 'Nunca se han cargado.',
			acciones: [],
		})
	}
	if (evidencia?.incompletas) {
		t.push({
			clave: 'evidencia',
			titulo: `Completa ${plural(evidencia.incompletas, 'visita', 'visitas')} del periodo`,
			detalle: 'Les falta una foto o la ubicación. Si esas cuentas pagan, su ficha no va a salir.',
			acciones: [{ texto: 'Ver por gestor', hacer: () => verVisitas('incompletas') }],
		})
	}
	return t.slice(0, 5)
}
