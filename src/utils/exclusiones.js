export const ERROR_EXCLUSIONES = 'No pudimos cargar los ejercicios que evitás. Volvé a intentar antes de generar o cambiar la semana.'

export const listaValida = ids => Array.isArray(ids) && ids.every(id => typeof id === 'string' && id.trim())

export async function leerExclusiones(leer) {
  try {
    const { ids, cache } = await leer()
    if (listaValida(ids)) {
      return { ids, estado: cache ? 'cache' : 'lista' }
    }
  } catch {
    // Sin una lectura confiable no se debe asumir una lista vacía.
  }
  return { ids: null, estado: 'error' }
}
