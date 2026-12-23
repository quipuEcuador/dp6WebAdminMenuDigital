/* eslint-disable no-bitwise, no-param-reassign, no-mixed-operators, max-len */
/* ---------------------------------------------------------------------
 * Las reglas de arriba se apagan SOLO en este archivo y a propósito:
 *
 *  - no-bitwise          la norma ISO/IEC 18004 (QR) está definida a
 *                        nivel de bits: campo de Galois GF(256), BCH,
 *                        máscaras... sin <<, >>, ^ y & no se puede
 *                        escribir, y reemplazarlos por aritmética lo
 *                        haría más lento y mucho más difícil de leer.
 *  - no-param-reassign   la matriz se construye por capas, cada función
 *                        escribe sobre la misma matriz que recibe;
 *                        copiarla en cada paso serían 8 copias por QR.
 *  - no-mixed-operators  índices del tipo tamano - 11 + col, donde los
 *                        paréntesis no aportan claridad.
 *  - max-len             una tabla de constantes de la norma.
 *
 * Es un algoritmo cerrado y verificado contra un lector real; no se
 * edita a mano. El resto del proyecto mantiene sus reglas intactas.
 * ------------------------------------------------------------------ */

/* =====================================================================
 * qr-mini.js — Generador de códigos QR, sin dependencias.
 * ---------------------------------------------------------------------
 * Se escribió a propósito sin librerías externas y sin servicios de
 * internet (nada de api.qrserver.com): los QR se arman en el navegador,
 * así funcionan aunque el comercio no tenga red hacia terceros y
 * ninguna URL sale del equipo.
 *
 * QR modelo 2, modo byte (UTF-8), corrección de errores M, versiones
 * 1 a 15 (hasta 412 caracteres: de sobra para cualquier enlace).
 *
 *   import { qrSvg } from './qr-mini';
 *   const svg = qrSvg('https://instagram.com/mi-restaurante');
 *   // -> string <svg...> listo para pintar, o para usar como src con
 *   //    qrDataUri(url) si lo necesitas dentro de un <img>.
 * ===================================================================== */

/* ---------- tabla de versiones, nivel de corrección M ----------
   [ecPorBloque, bloquesG1, datosG1, bloquesG2, datosG2] */
const VERSIONES_M = [
	null,
	[10, 1, 16, 0, 0],
	[16, 1, 28, 0, 0],
	[26, 1, 44, 0, 0],
	[18, 2, 32, 0, 0],
	[24, 2, 43, 0, 0],
	[16, 4, 27, 0, 0],
	[18, 4, 31, 0, 0],
	[22, 2, 38, 2, 39],
	[22, 3, 36, 2, 37],
	[26, 4, 43, 1, 44],
	[30, 1, 50, 4, 51],
	[22, 6, 36, 2, 37],
	[22, 8, 37, 1, 38],
	[24, 4, 40, 5, 41],
	[24, 5, 41, 5, 42],
];

/* posiciones de los patrones de alineación */
const ALINEACION = [
	null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
	[6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
	[6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70],
];

/* ---------- aritmética en GF(256) ---------- */
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(function tablas() {
	let x = 1;
	for (let i = 0; i < 255; i += 1) {
		EXP[i] = x;
		LOG[x] = i;
		x *= 2;
		if (x >= 256) x ^= 0x11d;
	}
	for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255];
}());

const mul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

/* g(x) = (x - a^0)(x - a^1)...  en orden DESCENDENTE: g[0] siempre 1.
   El orden importa: `corregir` lee gen[j + 1]. */
function polinomioGenerador(grado) {
	let g = [1];
	for (let i = 0; i < grado; i += 1) {
		const siguiente = new Array(g.length + 1).fill(0);
		for (let j = 0; j < g.length; j += 1) {
			siguiente[j] ^= g[j];
			siguiente[j + 1] ^= mul(g[j], EXP[i]);
		}
		g = siguiente;
	}
	return g;
}

function corregir(datos, cantidadEc) {
	const gen = polinomioGenerador(cantidadEc);
	const resto = new Array(cantidadEc).fill(0);
	for (let i = 0; i < datos.length; i += 1) {
		const factor = datos[i] ^ resto[0];
		resto.shift();
		resto.push(0);
		if (factor !== 0) {
			for (let j = 0; j < cantidadEc; j += 1) {
				resto[j] ^= mul(gen[j + 1], factor);
			}
		}
	}
	return resto;
}

/* ---------- texto a bytes UTF-8 ---------- */
function aBytes(texto) {
	const salida = [];
	for (let i = 0; i < texto.length; i += 1) {
		let c = texto.charCodeAt(i);
		if (c < 0x80) {
			salida.push(c);
		} else if (c < 0x800) {
			salida.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
		} else if (c >= 0xd800 && c <= 0xdbff && i + 1 < texto.length) {
			const bajo = texto.charCodeAt(i + 1);
			c = 0x10000 + ((c - 0xd800) << 10) + (bajo - 0xdc00);
			i += 1;
			salida.push(
				0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f),
				0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f),
			);
		} else {
			salida.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
		}
	}
	return salida;
}

function totalDatos(version) {
	const [, b1, d1, b2, d2] = VERSIONES_M[version];
	return (b1 * d1) + (b2 * d2);
}

function elegirVersion(cantidadBytes) {
	for (let v = 1; v <= 15; v += 1) {
		const bitsCabecera = 4 + (v < 10 ? 8 : 16);
		const cabe = ((totalDatos(v) * 8) - bitsCabecera) / 8;
		if (cantidadBytes <= cabe) return v;
	}
	return 0;
}

/* ---------- datos codificados + corrección, ya intercalados ---------- */
function codewords(bytes, version) {
	const bits = [];
	const push = (valor, cantidad) => {
		for (let i = cantidad - 1; i >= 0; i -= 1) bits.push((valor >> i) & 1);
	};
	push(0b0100, 4);
	push(bytes.length, version < 10 ? 8 : 16);
	bytes.forEach(b => push(b, 8));

	const capacidad = totalDatos(version) * 8;
	push(0, Math.min(4, capacidad - bits.length));
	while (bits.length % 8 !== 0) bits.push(0);

	const datos = [];
	for (let i = 0; i < bits.length; i += 8) {
		let b = 0;
		for (let j = 0; j < 8; j += 1) b = (b << 1) | bits[i + j];
		datos.push(b);
	}
	const relleno = [0xec, 0x11];
	let k = 0;
	while (datos.length < totalDatos(version)) {
		datos.push(relleno[k % 2]);
		k += 1;
	}

	const [ec, b1, d1, b2, d2] = VERSIONES_M[version];
	const bloquesDatos = [];
	const bloquesEc = [];
	let pos = 0;
	for (let i = 0; i < b1; i += 1) {
		const trozo = datos.slice(pos, pos + d1);
		pos += d1;
		bloquesDatos.push(trozo);
		bloquesEc.push(corregir(trozo, ec));
	}
	for (let i = 0; i < b2; i += 1) {
		const trozo = datos.slice(pos, pos + d2);
		pos += d2;
		bloquesDatos.push(trozo);
		bloquesEc.push(corregir(trozo, ec));
	}

	const salida = [];
	const maxDatos = Math.max(d1, d2);
	for (let i = 0; i < maxDatos; i += 1) {
		bloquesDatos.forEach((bloque) => {
			if (i < bloque.length) salida.push(bloque[i]);
		});
	}
	for (let i = 0; i < ec; i += 1) {
		bloquesEc.forEach(bloque => salida.push(bloque[i]));
	}
	return salida;
}

/* ---------- matriz ---------- */
function nuevaMatriz(tamano) {
	const m = [];
	for (let i = 0; i < tamano; i += 1) m.push(new Array(tamano).fill(null));
	return m;
}

function ponerBuscadores(m, tamano) {
	const dibujar = (fila, col) => {
		for (let r = -1; r <= 7; r += 1) {
			for (let c = -1; c <= 7; c += 1) {
				const y = fila + r;
				const x = col + c;
				if (y < 0 || y >= tamano || x < 0 || x >= tamano) continue; // eslint-disable-line no-continue
				const borde = r === -1 || r === 7 || c === -1 || c === 7;
				const dentro = r >= 2 && r <= 4 && c >= 2 && c <= 4;
				const marco = r >= 0 && r <= 6 && c >= 0 && c <= 6
					&& (r === 0 || r === 6 || c === 0 || c === 6);
				m[y][x] = !borde && (marco || dentro) ? 1 : 0;
			}
		}
	};
	dibujar(0, 0);
	dibujar(0, tamano - 7);
	dibujar(tamano - 7, 0);
}

function ponerAlineacion(m, version) {
	const pos = ALINEACION[version];
	pos.forEach((fila) => {
		pos.forEach((col) => {
			if (m[fila][col] !== null) return;
			for (let r = -2; r <= 2; r += 1) {
				for (let c = -2; c <= 2; c += 1) {
					const extremo = Math.max(Math.abs(r), Math.abs(c));
					m[fila + r][col + c] = extremo !== 1 ? 1 : 0;
				}
			}
		});
	});
}

function ponerTiempos(m, tamano) {
	for (let i = 8; i < tamano - 8; i += 1) {
		const v = i % 2 === 0 ? 1 : 0;
		if (m[6][i] === null) m[6][i] = v;
		if (m[i][6] === null) m[i][6] = v;
	}
}

function bchFormato(datos) {
	let valor = datos << 10;
	for (let i = 14; i >= 10; i -= 1) {
		if ((valor >> i) & 1) valor ^= 0x537 << (i - 10);
	}
	return ((datos << 10) | valor) ^ 0x5412;
}

function bchVersion(version) {
	let valor = version << 12;
	for (let i = 17; i >= 12; i -= 1) {
		if ((valor >> i) & 1) valor ^= 0x1f25 << (i - 12);
	}
	return (version << 12) | valor;
}

/* Los módulos de formato se escriben al final, pero hay que marcarlos
   antes para que los datos no se metan ahí. */
function reservarFormato(m, tamano) {
	for (let i = 0; i <= 8; i += 1) {
		if (m[8][i] === null) m[8][i] = 0;
		if (m[i][8] === null) m[i][8] = 0;
	}
	for (let i = 0; i < 8; i += 1) {
		if (m[8][tamano - 1 - i] === null) m[8][tamano - 1 - i] = 0;
		if (m[tamano - 1 - i][8] === null) m[tamano - 1 - i][8] = 0;
	}
	m[tamano - 8][8] = 1;
}

function ponerFormato(m, tamano, mascara) {
	const bits = bchFormato((0b00 << 3) | mascara); // 00 = nivel M
	for (let i = 0; i < 15; i += 1) {
		const bit = (bits >> i) & 1;
		if (i < 6) m[i][8] = bit;
		else if (i < 8) m[i + 1][8] = bit;
		else if (i === 8) m[8][7] = bit;
		else m[8][14 - i] = bit;

		if (i < 8) m[8][tamano - 1 - i] = bit;
		else m[tamano - 15 + i][8] = bit;
	}
	m[tamano - 8][8] = 1;
}

function ponerVersion(m, tamano, version) {
	if (version < 7) return;
	const bits = bchVersion(version);
	for (let i = 0; i < 18; i += 1) {
		const bit = (bits >> i) & 1;
		const fila = Math.floor(i / 3);
		const col = i % 3;
		m[fila][tamano - 11 + col] = bit;
		m[tamano - 11 + col][fila] = bit;
	}
}

const MASCARAS = [
	(r, c) => (r + c) % 2 === 0,
	r => r % 2 === 0,
	(r, c) => c % 3 === 0,
	(r, c) => (r + c) % 3 === 0,
	(r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
	(r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
	(r, c) => ((((r * c) % 2) + ((r * c) % 3)) % 2) === 0,
	(r, c) => ((((r + c) % 2) + ((r * c) % 3)) % 2) === 0,
];

/* Columnas de derecha a izquierda, de dos en dos. La columna 6 es la
   de sincronismo: se SALTA y el recorrido sigue desde la 5, así que
   después vienen la 3 y la 1 (no la 4 y la 2). */
function columnasDatos(tamano) {
	const pares = [];
	let col = tamano - 1;
	while (col >= 1) {
		if (col === 6) col -= 1;
		pares.push(col);
		col -= 2;
	}
	return pares;
}

function ponerDatos(m, tamano, bytes, mascara) {
	let indice = 0;
	let bit = 7;
	let arriba = true;
	columnasDatos(tamano).forEach((c0) => {
		for (let paso = 0; paso < tamano; paso += 1) {
			const fila = arriba ? tamano - 1 - paso : paso;
			for (let d = 0; d < 2; d += 1) {
				const c = c0 - d;
				if (m[fila][c] === null) {
					let valor = 0;
					if (indice < bytes.length) {
						valor = (bytes[indice] >> bit) & 1;
						bit -= 1;
						if (bit < 0) {
							bit = 7;
							indice += 1;
						}
					}
					m[fila][c] = MASCARAS[mascara](fila, c) ? valor ^ 1 : valor;
				}
			}
		}
		arriba = !arriba;
	});
}

function castigo(m, tamano) {
	let total = 0;
	/* 1. corridas de 5 o más */
	for (let i = 0; i < tamano; i += 1) {
		let seguidasF = 1;
		let seguidasC = 1;
		for (let j = 1; j < tamano; j += 1) {
			seguidasF = m[i][j] === m[i][j - 1] ? seguidasF + 1 : 1;
			if (seguidasF === 5) total += 3;
			else if (seguidasF > 5) total += 1;
			seguidasC = m[j][i] === m[j - 1][i] ? seguidasC + 1 : 1;
			if (seguidasC === 5) total += 3;
			else if (seguidasC > 5) total += 1;
		}
	}
	/* 2. bloques 2x2 */
	for (let i = 0; i < tamano - 1; i += 1) {
		for (let j = 0; j < tamano - 1; j += 1) {
			const v = m[i][j];
			if (v === m[i][j + 1] && v === m[i + 1][j] && v === m[i + 1][j + 1]) total += 3;
		}
	}
	/* 3. patrón 1:1:3:1:1 */
	const patron = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
	const inverso = patron.slice().reverse();
	const coincide = (lista, desde, modelo) => modelo.every((v, k) => lista[desde + k] === v);
	for (let i = 0; i < tamano; i += 1) {
		const fila = m[i];
		const col = m.map(f => f[i]);
		for (let j = 0; j + 11 <= tamano; j += 1) {
			if (coincide(fila, j, patron) || coincide(fila, j, inverso)) total += 40;
			if (coincide(col, j, patron) || coincide(col, j, inverso)) total += 40;
		}
	}
	/* 4. proporción de oscuros */
	let oscuros = 0;
	m.forEach(fila => fila.forEach((v) => { oscuros += v; }));
	const porcentaje = (oscuros * 100) / (tamano * tamano);
	total += Math.floor(Math.abs(porcentaje - 50) / 5) * 10;
	return total;
}

/* ---------- API ---------- */

/* Devuelve la matriz de módulos (1 = negro) o null si no se pudo. */
export function qrMatriz(texto) {
	if (!texto) return null;
	const bytes = aBytes(String(texto));
	const version = elegirVersion(bytes.length);
	if (!version) return null;

	const tamano = (version * 4) + 17;
	const datos = codewords(bytes, version);
	const flujo = datos;

	let mejor = null;
	let mejorCastigo = Infinity;
	for (let mascara = 0; mascara < 8; mascara += 1) {
		const m = nuevaMatriz(tamano);
		ponerBuscadores(m, tamano);
		ponerAlineacion(m, version);
		ponerTiempos(m, tamano);
		reservarFormato(m, tamano);
		if (version >= 7) ponerVersion(m, tamano, version);

		ponerDatos(m, tamano, flujo, mascara);
		ponerFormato(m, tamano, mascara);

		const puntos = castigo(m, tamano);
		if (puntos < mejorCastigo) {
			mejorCastigo = puntos;
			mejor = m;
		}
	}
	return mejor;
}

/* SVG listo para pintar. `color` es el color de los módulos. */
export function qrSvg(texto, opciones) {
	const { color = '#111111', fondo = '#ffffff', margen = 2 } = opciones || {};
	const m = qrMatriz(texto);
	if (!m) return '';
	const n = m.length;
	const total = n + (margen * 2);
	let d = '';
	for (let y = 0; y < n; y += 1) {
		for (let x = 0; x < n; x += 1) {
			if (m[y][x]) d += `M${x + margen} ${y + margen}h1v1h-1z`;
		}
	}
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">`
		+ `<rect width="${total}" height="${total}" fill="${fondo}"/>`
		+ `<path d="${d}" fill="${color}"/></svg>`;
}

/* Para usar directo en un <img src="..."> */
export function qrDataUri(texto, opciones) {
	const svg = qrSvg(texto, opciones);
	if (!svg) return '';
	return `data:image/svg+xml;charset=utf8,${encodeURIComponent(svg)}`;
}

export default qrSvg;