/* =====================================================================
 * src/hooks/useMenuSettings.js
 * ---------------------------------------------------------------------
 * Entrega la configuración del menú digital lista para usar.
 *
 * 1. La busca dentro del `commerce` que devuelve useMenuData().
 * 2. Si no está (porque ese hook mapea el comercio y descarta
 *    `settings`), vuelve a pedir el documento original con la MISMA
 *    llamada que ya usa el proyecto y la saca de ahí.
 *
 * Devuelve { cfg, baseTheme, listo }.
 * ===================================================================== */
import { useEffect, useMemo, useState } from 'react';
import {
	readMenuSettings,
	menuThemeOverrides,
	fetchCommerceDocument,
} from '../config/menu-settings';

export function useMenuSettings(commerce, slug) {
	const [documento, setDocumento] = useState(null);
	const [listo, setListo] = useState(false);

	/* ¿ya viene la configuración dentro del commerce mapeado? */
	const directo = useMemo(() => readMenuSettings(commerce), [commerce]);

	useEffect(() => {
		if (!commerce) return undefined;
		if (directo.configured) {
			setListo(true);
			return undefined;
		}
		let cancelado = false;
		fetchCommerceDocument(commerce, slug)
			.then((doc) => {
				if (!cancelado) setDocumento(doc || null);
			})
			.catch(() => {
				/* si falla, el menú sigue con sus valores por defecto */
			})
			.finally(() => {
				if (!cancelado) setListo(true);
			});
		return () => {
			cancelado = true;
		};
	}, [commerce, slug, directo.configured]);

	const cfg = useMemo(
		() => (directo.configured ? directo : readMenuSettings(commerce, documento)),
		[directo, commerce, documento],
	);

	const baseTheme = useMemo(
		() => menuThemeOverrides(cfg, commerce && commerce.theme),
		[cfg, commerce],
	);

	return { cfg, baseTheme, listo };
}

export default useMenuSettings;