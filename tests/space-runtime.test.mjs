import test from 'node:test';
import assert from 'node:assert/strict';
import {
    spaceRuntime,
    disposeSpaceRuntime,
    sourceData,
    updateSpaceSource,
    applySpaceFilter,
    clearSpaceFilter,
    visiblePointLayers,
    uniqueFeatures,
    datedLayerUrl,
    featureProperties,
    readSpaceDraft,
    saveSpaceDraft,
    parseProjectPolygons,
} from '../src/components/map/space-runtime.js';
const collection = (features) => ({ type: 'FeatureCollection', features });
const point = (id, kind = 'a') => ({
    type: 'Feature',
    id,
    geometry: { type: 'Point', coordinates: [id, id] },
    properties: { kind },
});
const mapFixture = () => {
    const sources = new Map();
    return {
        sources,
        getSource: (id) => sources.get(id),
        addSource(id, { data }) {
            sources.set(id, {
                _data: data,
                setData(next) {
                    this._data = next;
                },
            });
        },
        getStyle: () => ({
            layers: [
                { id: '1', source: 'one', type: 'circle', layout: {} },
                { id: '2', type: 'circle', layout: { visibility: 'none' } },
            ],
        }),
    };
};
test('la lectura GeoJSON conserva colecciones y rechaza cuerpos inválidos', () => {
    const map = mapFixture();
    assert.throws(() => updateSpaceSource(map, 'one', undefined));
    updateSpaceSource(map, 'one', collection([point(1)]));
    assert.equal(map.getSource('one')._data.features.length, 1);
});
test('filtros permanecen en la instancia, permiten ampliar selección y se recupera el original', () => {
    const map = mapFixture();
    updateSpaceSource(map, 'one', collection([point(1), point(2, 'b')]));
    applySpaceFilter(map, 'one', { kind: ['a'] });
    assert.equal(map.getSource('one')._data.features.length, 1);
    assert.equal(sourceData(map, 'one').features.length, 2);
    applySpaceFilter(map, 'one', { kind: ['a', 'b'] });
    assert.equal(map.getSource('one')._data.features.length, 2);
    applySpaceFilter(map, 'one', { kind: ['a'] });
    clearSpaceFilter(map, 'one');
    assert.equal(map.getSource('one')._data.features.length, 2);
});
test('actualización respeta el filtro sólo de su fuente y conserva el resto de capas', () => {
    const map = mapFixture();
    updateSpaceSource(map, 'one', collection([point(1)]));
    updateSpaceSource(map, 'two', collection([point(2, 'b')]));
    applySpaceFilter(map, 'one', { kind: ['a'] });
    updateSpaceSource(map, 'one', collection([point(3), point(4, 'b')]));
    updateSpaceSource(map, 'two', collection([point(5, 'b')]));
    assert.equal(map.getSource('one')._data.features.length, 1);
    assert.equal(map.getSource('two')._data.features.length, 1);
});
test('respuesta tardía no revive el mapa retirado ni modifica su fuente', () => {
    const map = mapFixture();
    updateSpaceSource(map, 'one', collection([point(1)]));
    disposeSpaceRuntime(map);
    updateSpaceSource(map, 'one', collection([point(2)]));
    assert.equal(map.getSource('one')._data.features[0].id, 1);
});
test('una capa visible, ninguna, varias y capas auxiliares se distinguen correctamente', () => {
    const map = mapFixture();
    assert.equal(visiblePointLayers(map).status, 1);
    map.getStyle = () => ({
        layers: [{ id: '1', type: 'circle', layout: { visibility: 'none' } }],
    });
    assert.equal(visiblePointLayers(map).status, 0);
    map.getStyle = () => ({
        layers: [
            { id: 'clusters_1', type: 'circle', layout: {} },
            { id: 'gl-draw-points', type: 'circle' },
        ],
    });
    assert.equal(visiblePointLayers(map).status, 0);
    map.getStyle = () => ({
        layers: [
            { id: '1', type: 'circle' },
            { id: '2', type: 'circle' },
        ],
    });
    assert.equal(visiblePointLayers(map).status, 2);
    spaceRuntime(map).layers.set('1', {});
    assert.equal(visiblePointLayers(map).status, 1);
});
test('identidades GeoJSON y geometrías sin cuenta no se colapsan; duplicados sí', () => {
    const a = point(1),
        b = point(2);
    assert.equal(uniqueFeatures([a, b, a]).length, 2);
    const noIds = [
        { geometry: a.geometry, properties: { nombre: 'A' } },
        { geometry: b.geometry, properties: { nombre: 'B' } },
    ];
    assert.equal(uniqueFeatures(noIds).length, 2);
});
test('JSON de propiedades inválido no bloquea; cadenas y objetos son compatibles', () => {
    assert.equal(
        featureProperties({ properties: { data_json: 'bad', cuenta: 'one' } })
            .cuenta,
        'one',
    );
    assert.equal(
        featureProperties({ properties: { data_json: '{"kind":"a"}' } }).kind,
        'a',
    );
    assert.equal(
        featureProperties({ properties: { data_json: { kind: 'b' } } }).kind,
        'b',
    );
});
test('periodo incluye el día final completo, valida rangos y preserva maxFeatures', () => {
    const input = 'https://example.test/wfs?service=WFS&maxFeatures=100';
    const url = new URL(
        datedLayerUrl(input, {
            periodoInicial: '2026-12-01',
            periodoFinal: '2026-12-17',
        }),
    );
    assert.match(url.searchParams.get('cql_filter'), /2026-12-18T00:00:00/);
    assert.equal(url.searchParams.get('maxFeatures'), '100');
    for (const range of [
        { periodoInicial: '2026-12-18', periodoFinal: '2026-12-17' },
        { periodoInicial: '2026-02-31', periodoFinal: '2026-12-17' },
    ])
        assert.throws(() => datedLayerUrl(input, range));
});
test('borradores se conservan separados por propietario/plaza y sin referencias de marcadores', () => {
    saveSpaceDraft(42, 10, {
        polygons: [{ id: 'one', marker: { remove() {} } }],
        projectId: 'saved',
    });
    assert.equal(readSpaceDraft(42, 10).polygons[0].id, 'one');
    assert.equal(readSpaceDraft(42, 10).polygons[0].marker, undefined);
    assert.equal(readSpaceDraft(42, 8), undefined);
    assert.equal(readSpaceDraft(43, 10), undefined);
});
test('proyectos admiten JSON y arreglos, rechazan datos malformados antes de dibujar', () => {
    const polygons = [
        {
            coordenadas: [
                [
                    [0, 0],
                    [1, 0],
                    [0, 0],
                ],
            ],
        },
    ];
    assert.deepEqual(parseProjectPolygons(JSON.stringify(polygons)), polygons);
    assert.equal(parseProjectPolygons(polygons), polygons);
    for (const value of [null, 'bad', '{}', [{}]])
        assert.throws(() => parseProjectPolygons(value));
});

test('mapa de calor conserva puntos aislados y retira todos sus recursos al quitarlo', async () => {
    const { createSpaceHeatmap, removeSpaceHeatmap } =
        await import('../src/components/map/space-runtime.js');
    const sources = new Map([['one', { _data: collection([point(1)]) }]]),
        layers = new Map([
            [
                '1',
                {
                    id: '1',
                    type: 'circle',
                    source: 'one',
                    paint: { 'circle-color': '#254061' },
                },
            ],
        ]);
    const map = {
        getStyle: () => ({ layers: [...layers.values()] }),
        getSource: (id) => sources.get(id),
        getLayer: (id) => layers.get(id),
        addSource(id, data) {
            sources.set(id, data);
        },
        addLayer(layer) {
            layers.set(layer.id, layer);
        },
        setLayoutProperty(id, key, value) {
            layers.get(id).layout = { [key]: value };
        },
        removeLayer: (id) => layers.delete(id),
        removeSource: (id) => sources.delete(id),
    };
    createSpaceHeatmap(map, { layer_id: 1, name_layer: 'one' });
    assert(layers.has('cluster-single_1'));
    assert.equal(layers.get('1').layout.visibility, 'none');
    removeSpaceHeatmap(map, { layer_id: 1, name_layer: 'one' });
    assert.equal(layers.size, 1);
    assert.equal(sources.size, 1);
    assert.equal(layers.get('1').layout.visibility, 'visible');
});
test('fallo parcial al crear calor conserva capa original y limpia fuentes parciales', async () => {
    const { createSpaceHeatmap } =
        await import('../src/components/map/space-runtime.js');
    const sources = new Map([['one', { _data: collection([point(1)]) }]]),
        layers = new Map([['1', { id: '1', type: 'circle', source: 'one' }]]);
    const map = {
        getStyle: () => ({ layers: [...layers.values()] }),
        getSource: (id) => sources.get(id),
        getLayer: (id) => layers.get(id),
        addSource(id, data) {
            sources.set(id, data);
        },
        addLayer() {
            throw Error('simulated');
        },
        setLayoutProperty(id, key, value) {
            layers.get(id).layout = { [key]: value };
        },
        removeLayer: (id) => layers.delete(id),
        removeSource: (id) => sources.delete(id),
    };
    assert.throws(() =>
        createSpaceHeatmap(map, { layer_id: 1, name_layer: 'one' }),
    );
    assert.equal(sources.size, 1);
    assert.equal(layers.get('1').layout.visibility, 'visible');
});
