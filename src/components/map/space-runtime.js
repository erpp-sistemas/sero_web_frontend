// Estado exclusivamente del visor Ser0 Space, separado por instancia y por propietario/plaza.
const runtimes = new WeakMap();
const drafts = new Map();
export const spaceRuntime = (map) => {
    if (!runtimes.has(map))
        runtimes.set(map, {
            originals: new Map(),
            filters: new Map(),
            layers: new Map(),
            disposed: false,
        });
    return runtimes.get(map);
};
export const disposeSpaceRuntime = (map) => {
    if (map) spaceRuntime(map).disposed = true;
};
export const readSpaceDraft = (owner, place) => drafts.get(`${owner}:${place}`);
export const saveSpaceDraft = (owner, place, draft) =>
    drafts.set(`${owner}:${place}`, {
        ...draft,
        polygons: (draft.polygons || []).map((value) => {
            const polygon = { ...value };
            delete polygon.marker;
            return polygon;
        }),
    });
export const featureProperties = (feature) => {
    const props = feature?.properties || {};
    try {
        const extra =
            typeof props.data_json === 'string'
                ? JSON.parse(props.data_json)
                : props.data_json;
        return {
            ...props,
            ...(extra && typeof extra === 'object' && !Array.isArray(extra)
                ? extra
                : {}),
        };
    } catch {
        return props;
    }
};
export const featureKey = (feature) =>
    JSON.stringify([
        feature.source || '',
        feature.id ??
            feature.properties?.id ??
            feature.properties?.id_cuenta ??
            null,
        feature.geometry,
        feature.id == null ? feature.properties : null,
    ]);
export const uniqueFeatures = (features) => [
    ...new Map(features.map((f) => [featureKey(f), f])).values(),
];
export const filteredFeatures = (features, filters = {}) =>
    features.filter((feature) =>
        Object.entries(filters).every(
            ([field, values]) =>
                !values?.length ||
                values.includes(String(featureProperties(feature)[field])),
        ),
    );
export const sourceData = (map, name) =>
    spaceRuntime(map).originals.get(name) || map.getSource(name)?._data;
export const updateSpaceSource = (map, name, data) => {
    const state = spaceRuntime(map);
    if (state.disposed) return;
    if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features))
        throw Error('El servicio no devolvió una colección de datos válida');
    const snapshot = {
        ...data,
        features: data.features.map((f) => ({
            ...f,
            properties: { ...f.properties },
        })),
    };
    state.originals.set(name, snapshot);
    const displayed = {
        ...snapshot,
        features: filteredFeatures(snapshot.features, state.filters.get(name)),
    };
    const source = map.getSource(name);
    if (source) source.setData(displayed);
    else map.addSource(name, { type: 'geojson', data: displayed });
};
export const applySpaceFilter = (map, name, filters) => {
    const data = sourceData(map, name);
    if (!data?.features) throw Error('La capa no tiene datos disponibles');
    const state = spaceRuntime(map);
    if (!state.originals.has(name))
        state.originals.set(name, { ...data, features: [...data.features] });
    state.filters.set(name, filters);
    map.getSource(name).setData({
        ...data,
        features: filteredFeatures(data.features, filters),
    });
};
export const clearSpaceFilter = (map, name) => {
    const state = spaceRuntime(map);
    state.filters.delete(name);
    const data = state.originals.get(name);
    if (data && map.getSource(name))
        map.getSource(name).setData({ ...data, features: [...data.features] });
};
export const visiblePointLayers = (map) => {
    const layers = (map?.getStyle()?.layers || []).filter(
        (layer) =>
            layer.type === 'circle' &&
            !/^(gl-draw|clusters_|cluster-total_|cluster-single_)/.test(
                layer.id,
            ) &&
            layer.layout?.visibility !== 'none' &&
            (!runtimes.has(map) ||
                spaceRuntime(map).layers.has(String(layer.id))),
    );
    return {
        status: layers.length === 1 ? 1 : layers.length > 1 ? 2 : 0,
        layers_visibles: layers,
        message:
            layers.length === 1
                ? 'Una capa visible'
                : layers.length
                  ? 'Hay más de una capa visible'
                  : 'No hay capas de puntos visibles',
    };
};
export const datedLayerUrl = (url, range) => {
    const result = new URL(url);
    if (range) {
        const { periodoInicial: start, periodoFinal: end } = range;
        const valid = (value) =>
            /^\d{4}-\d{2}-\d{2}$/.test(value) &&
            !Number.isNaN(Date.parse(value)) &&
            new Date(value).toISOString().startsWith(value);
        if (!valid(start) || !valid(end) || start > end)
            throw Error('El periodo de fechas no es válido');
        const next = new Date(end + 'T00:00:00Z');
        next.setUTCDate(next.getUTCDate() + 1);
        result.searchParams.set(
            'cql_filter',
            `fecha_filter >= '${start}T00:00:00' AND fecha_filter < '${next.toISOString().slice(0, 10)}T00:00:00'`,
        );
    }
    return result.href;
};
export const waitForSpaceMap = (map) => {
    if (!map || spaceRuntime(map).disposed)
        return Promise.reject(Error('El mapa ya no está disponible'));
    if (map.isStyleLoaded()) return Promise.resolve();
    return new Promise((resolve, reject) => {
        const finish = (error) => {
            clearTimeout(timer);
            map.off('load', loaded);
            map.off('error', failed);
            error ? reject(error) : resolve();
        };
        const loaded = () => finish();
        const failed = () => finish(Error('No se pudo cargar el mapa base'));
        const timer = setTimeout(
            () => finish(Error('El mapa está tardando en cargar')),
            20000,
        );
        map.once('load', loaded);
        map.once('error', failed);
    });
};
export const parseProjectPolygons = (value) => {
    const polygons = typeof value === 'string' ? JSON.parse(value) : value;
    if (
        !Array.isArray(polygons) ||
        polygons.some(
            (p) => !Array.isArray(p.coordenadas) || !p.coordenadas.length,
        )
    )
        throw Error('El proyecto contiene polígonos inválidos');
    return polygons;
};
export const captureSpaceRoutes = (map) => {
    try {
        return (map?.getStyle()?.layers || [])
            .filter((layer) => layer.id.startsWith('route-'))
            .map((layer) => ({
                layer: { ...layer },
                data: map.getSource(layer.source)?._data,
            }))
            .filter((route) => route.data?.type);
    } catch {
        return [];
    }
};
export const removeSpaceHeatmap = (map, layer) => {
    const id = String(layer.layer_id),
        source = `cluster-${layer.name_layer}`;
    for (const name of [
        `clusters_${id}`,
        `cluster-total_${id}`,
        `cluster-single_${id}`,
    ])
        if (map.getLayer(name)) map.removeLayer(name);
    if (map.getSource(source)) map.removeSource(source);
    if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'visible');
};
export const createSpaceHeatmap = (map, layer) => {
    const id = String(layer.layer_id),
        source = `cluster-${layer.name_layer}`;
    const original = (map.getStyle().layers || []).find(
        (item) => item.id === id,
    );
    const data = map.getSource(layer.name_layer)?._data;
    if (original?.type !== 'circle' || !Array.isArray(data?.features))
        throw Error('Selecciona una capa de puntos cargada');
    if (map.getSource(source))
        throw Error('El mapa de calor de esta capa ya está generado');
    const hasTotal = data.features.some(
        (feature) => feature.properties?.total !== undefined,
    );
    try {
        map.addSource(source, {
            type: 'geojson',
            data,
            cluster: true,
            clusterMaxZoom: 16,
            clusterRadius: 30,
            ...(hasTotal
                ? {
                      clusterProperties: {
                          sum: ['+', ['to-number', ['get', 'total'], 0]],
                      },
                  }
                : {}),
        });
        map.addLayer({
            id: `clusters_${id}`,
            type: 'circle',
            source,
            filter: ['has', 'point_count'],
            paint: {
                'circle-color': [
                    'step',
                    ['get', 'point_count'],
                    '#51bbd6',
                    200,
                    '#75f183',
                    750,
                    '#dde25c',
                ],
                'circle-radius': [
                    'step',
                    ['get', 'point_count'],
                    20,
                    200,
                    30,
                    750,
                    40,
                ],
            },
        });
        map.addLayer({
            id: `cluster-total_${id}`,
            type: 'symbol',
            source,
            filter: ['has', 'point_count'],
            layout: {
                'text-field': hasTotal
                    ? [
                          'concat',
                          [
                              'format',
                              ['get', 'point_count_abbreviated'],
                              { 'font-scale': 0.3 },
                              '\n',
                              {},
                          ],
                          [
                              'number-format',
                              ['get', 'sum'],
                              { locale: 'en', 'max-fraction-digits': 2 },
                          ],
                      ]
                    : ['get', 'point_count_abbreviated'],
                'text-size': 12,
            },
        });
        map.addLayer({
            id: `cluster-single_${id}`,
            type: 'circle',
            source,
            filter: ['!', ['has', 'point_count']],
            paint: { ...original.paint },
        });
        map.setLayoutProperty(id, 'visibility', 'none');
    } catch (error) {
        removeSpaceHeatmap(map, layer);
        throw error;
    }
};
