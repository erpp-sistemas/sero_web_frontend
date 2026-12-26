import { useRef, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { placeById } from '../../api/place'

// REDUX
import { useDispatch, useSelector } from 'react-redux'
import { setDraw, setLayersActivos } from '../../redux/featuresSlice'
import { setPlazaMapa } from '../../redux/plazaMapa.Slice'
import { setMapa } from '../../redux/mapaSlice'
import { setFeatures, setCoordinates, setPuntosInPoligono, setPolygonsCreated } from '../../redux/featuresSlice'

// COMPONENTS
import ModalinfoPolygonPdf from '../../components/map/ModalinfoPolygonPdf';
import ModalQuestion from '../../components/modals/ModalQuestion';
import ModalInfoPolygon from '../../components/map/ModalInfoPolygon'
import ModalInfoPolygons from '../../components/map/ModalInfoPolygons'
import ModalSaveProject from '../../components/map/ModalSaveProject';
import { getIcon } from '../../data/Icons'
import Tools from '../../components/map/Tools'

// LIBRERIES MAP
import { Marker } from 'mapbox-gl';
import '../../config/mapboxToken' // S21
import { crearMapa, quitarMapa, DETALLE_WEBGL } from '../../utils/mapaSeguro'
import { visiblePointLayers, uniqueFeatures, readSpaceDraft, saveSpaceDraft, spaceRuntime, disposeSpaceRuntime, captureSpaceRoutes } from '../../components/map/space-runtime'
import MapboxDraw from "@mapbox/mapbox-gl-draw"
import * as turf from '@turf/turf'

// MATERIAL UI
import Tooltip from '@mui/material/Tooltip';
import { Alert, Button } from '@mui/material';
import TemaModulosSero from '../../tema/TemaModulosSero';
import { medidas } from '../../tema/seroTheme';
import './mapa-plaza.css';


const stylesMap = {
    height: `calc(100vh - ${medidas.barra}px)`,
    width: '100vw',
    position: 'fixed',
    top: `${medidas.barra}px`,
    left: 0,
}

const Mapa = () => {

    const user = useSelector(state => state.user);
    const polygonsCreated = useSelector(state => state.features.polygonsCreated);
    const dispatch = useDispatch();
    const mapDiv = useRef(null);
    const { place_id } = useParams();

    const [plaza, setPlaza] = useState(null);
    //const [polygonsCreated, setPolygonsCreated] = useState([]);
    const [lastPolygonCreated, setLastPolygonCreated] = useState(null);
    const [drawMap, setDrawMap] = useState(null);

    const [showModalInfoPolygon, setShowModalInfoPolygon] = useState(false);
    const [showModalInfoPolygons, setShowModalInfoPolygons] = useState(false);
    const [showModalPdf, setShowModalPdf] = useState(false);
    const [showModalQuestion, setShowModalQuestion] = useState(false);
    const [dataPdf, setDataPdf] = useState([]);

    const [showModalSaveProject, setShowModalSaveProject] = useState(false);
    const [idProject, setIdProject] = useState(Math.random().toString(36).substring(2, 15));
    const [dataProject, setDataProject] = useState(null);
    const [showModalCleanPolygons, setShowModalCleanPolygons] = useState(false);
    const [statusProject, setStatusProject] = useState({});
    const [showToolPolygons, setShowToolPolygons] = useState(false);

    const polygonsStorage = useRef([]);
    const mapRef = useRef(null);
    const functionDelete = useRef(null)
    const mapaCreado = useRef(null)

    const [sessionKey, setSessionKey] = useState('');
    const [mapError, setMapError] = useState('');
    const [mapAttempt, setMapAttempt] = useState(0);
    const latestDraft = useRef(null);
    const requestedKey = `${user.user_id}:${place_id}`;
    if (sessionKey === requestedKey) latestDraft.current = {key:requestedKey,polygons:polygonsCreated,projectId:idProject,dataProject};

    useEffect(() => {
        let active = true;
        const key = `${user.user_id}:${place_id}`;
        const draft = readSpaceDraft(user.user_id,place_id);
        polygonsStorage.current = draft?.polygons || [];
        dispatch(setPolygonsCreated(polygonsStorage.current));
        dispatch(setLayersActivos([])); dispatch(setFeatures([])); dispatch(setCoordinates({}));
        dispatch(setDraw(null)); dispatch(setMapa(null));
        setIdProject(draft?.projectId || crypto.randomUUID());
        setDataProject(draft?.dataProject || null);
        setPlaza(null); setMapError(''); setSessionKey(key); setLastPolygonCreated(null); setStatusProject({});
        setShowModalQuestion(false); setShowModalCleanPolygons(false); setShowModalSaveProject(false);
        setShowModalInfoPolygon(false); setShowModalInfoPolygons(false); setShowModalPdf(false);
        const loadPlace = async () => {
            try {
                const {data} = await placeById(place_id);
                const found = Array.isArray(data) ? data[0] : null;
                if (!found || Number(found.place_id) !== Number(place_id)) throw Error('La plaza no está disponible');
                if (active) { dispatch(setPlazaMapa(found)); setPlaza(found); }
            } catch { if (active) setMapError('No se pudo cargar la plaza. Vuelve a la lista de plazas e intenta de nuevo.'); }
        };
        loadPlace();
        return () => {
            active = false;
            if (latestDraft.current?.key === key) saveSpaceDraft(user.user_id,place_id,{...latestDraft.current,routes:captureSpaceRoutes(mapaCreado.current)});
            disposeSpaceRuntime(mapaCreado.current);
            quitarMapa(mapaCreado.current); mapaCreado.current = null;
            dispatch(setMapa(null)); dispatch(setDraw(null));
        };
    }, [place_id,user.user_id,dispatch]);

    useEffect(() => {
        if (plaza) generateMap();
    }, [plaza,mapAttempt])

    useEffect(() => {
        if (sessionKey === requestedKey) polygonsStorage.current = polygonsCreated;
    }, [polygonsCreated,sessionKey,requestedKey]);

    useEffect(() => {
        if (lastPolygonCreated) {
            addPolygonStorage(lastPolygonCreated);
        }
    }, [lastPolygonCreated])

    useEffect(() => {
        if (polygonsCreated.length > 0) {

            let projectsIds = [];

            polygonsCreated.forEach(polygon => {
                if (polygon.project_id && polygon.project_id !== undefined) {
                    projectsIds.push(polygon.project_id);
                }
            })
            projectsIds = getUniqueProjects(projectsIds);
            if (projectsIds.length > 1) setStatusProject({ status: 3, comment: 'Hay polígonos de diferentes proyectos, no se puede actualizar el proyecto' });
            if (projectsIds.length === 1 && projectsIds[0] === idProject) setStatusProject({ status: 1, comment: 'Hay polígonos de un solo proyecto y es el mismo que el del proyecto actual' });
            if (projectsIds.length === 1 && projectsIds[0] !== idProject) setStatusProject({ status: 2, comment: 'Hay polígonos de un solo proyecto y es diferente al del proyecto actual' });
            if (projectsIds.length === 0) setStatusProject({ status: 4, comment: 'No hay polígonos de ningún proyecto' });
        }
    }, [polygonsCreated,idProject])

    const getUniqueProjects = (projects) => {
        const uniqueProjects = [];
        const projectIds = new Set();
        projects.forEach(project => {
            if (!projectIds.has(project)) {
                projectIds.add(project);
                uniqueProjects.push(project);
            }
        });
        return uniqueProjects;
    }


    const generateMap = () => {
        disposeSpaceRuntime(mapaCreado.current);
        quitarMapa(mapaCreado.current);
        const map = crearMapa({
            container: mapDiv.current,
            style: 'mapbox://styles/mapbox/streets-v11?optimize=true',
            center: [plaza.longitud, plaza.latitud], zoom: 12
        }, {onFalla:() => setMapError(DETALLE_WEBGL)});
        mapaCreado.current = map;
        if (!map) { dispatch(setMapa(null)); return; }
        spaceRuntime(map);

        dispatch(setMapa(map));
        const draw = new MapboxDraw({
            displayControlsDefault: false,
            controls: {
                polygon: true,
                trash: true
            },
            styles: [
                {
                    id: 'gl-draw-polygon-fill-inactive',
                    type: 'fill',
                    filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Polygon']],
                    paint: {
                        'fill-color': '#3bb2d0',
                        'fill-opacity': 0.2
                    }
                },
                {
                    id: 'gl-draw-polygon-fill-active',
                    type: 'fill',
                    filter: ['all', ['==', 'active', 'true'], ['==', '$type', 'Polygon']],
                    paint: {
                        'fill-color': '#fbb03b',
                        'fill-opacity': 0.2
                    }
                },

                {
                    id: 'gl-draw-polygon-stroke-inactive',
                    type: 'line',
                    filter: ['all', ['==', 'active', 'false'], ['==', '$type', 'Polygon']],
                    layout: {
                        'line-cap': 'round',
                        'line-join': 'round'
                    },
                    paint: {
                        'line-color': '#000000',
                        'line-width': 2
                    }
                },
                {
                    id: 'gl-draw-polygon-stroke-active',
                    type: 'line',
                    filter: ['all', ['==', 'active', 'true'], ['==', '$type', 'Polygon']],
                    layout: {
                        'line-cap': 'round',
                        'line-join': 'round'
                    },
                    paint: {
                        'line-color': '#fbb03b',
                        'line-width': 2
                    }
                },

                {
                    id: 'gl-draw-polygon-and-line-vertex-halo-active',
                    type: 'circle',
                    filter: [
                        'all',
                        ['==', 'meta', 'vertex'],
                        ['==', '$type', 'Point'],
                        ['==', 'active', 'true']
                    ],
                    paint: {
                        'circle-radius': 8,
                        'circle-color': '#FFF'
                    }
                },
                {
                    id: 'gl-draw-polygon-and-line-vertex-active',
                    type: 'circle',
                    filter: [
                        'all',
                        ['==', 'meta', 'vertex'],
                        ['==', '$type', 'Point'],
                        ['==', 'active', 'true']
                    ],
                    paint: {
                        'circle-radius': 5,
                        'circle-color': '#fbb03b'
                    }
                },

                {
                    id: 'gl-draw-polygon-and-line-midpoint',
                    type: 'circle',
                    filter: [
                        'all',
                        ['==', 'meta', 'midpoint'],
                        ['==', '$type', 'Point']
                    ],
                    paint: {
                        'circle-radius': 4,
                        'circle-color': '#fbb03b'
                    }
                },

                {
                    'id': 'gl-draw-polygon-and-line-vertex-inactive',
                    'type': 'circle',
                    'filter': ['all', ['==', 'meta', 'vertex'], ['==', '$type', 'Point'], ['==', 'active', 'false']],
                    'paint': {
                        'circle-radius': 2,
                        'circle-color': '#3bb2d0'
                    }
                },

            ]
        });

        mapRef.current = map;
        setDrawMap(draw);

        map.addControl(draw)
        dispatch(setDraw(draw))
        map.once('load', () => {
            if (spaceRuntime(map).disposed) return;
            const restored = polygonsStorage.current.map((stored) => {
                const polygon = {...stored}; delete polygon.marker;
                const ids = draw.add({type:'Feature',id:polygon.draw_id || polygon.id,
                    geometry:{type:'Polygon',coordinates:polygon.coordenadas},properties:{}});
                let marker;
                if (polygon.user?.foto) {
                    const image = document.createElement('img'); image.src=polygon.user.foto;
                    image.style.width='50px'; image.style.height='50px'; image.style.borderRadius='50%';
                    marker = new Marker({element:image}).setLngLat(turf.centroid({type:'Polygon',coordinates:polygon.coordenadas}).geometry.coordinates).addTo(map);
                }
                return {...polygon,draw_id:ids[0],...(marker ? {marker} : {})};
            });
            for (const route of readSpaceDraft(user.user_id,place_id)?.routes || []) {
                if (!map.getSource(route.layer.source)) map.addSource(route.layer.source,{type:'geojson',data:route.data});
                if (!map.getLayer(route.layer.id)) map.addLayer(route.layer);
            }
            polygonsStorage.current = restored;
            dispatch(setPolygonsCreated(restored));
        });

        map.on('click', function (e) {
            const ownSources = new Set([...spaceRuntime(map).layers.values()].map(layer => layer.name_layer));
            let features = map.queryRenderedFeatures(e.point).filter(feature => ownSources.has(feature.source) || String(feature.layer?.id).endsWith('-layer'));
            // console.log("features ", features);
            if (features.length) {
                features = quitarDuplicados(features);
                if (features[0].properties) {
                    dispatch(setPuntosInPoligono(features[0].properties))
                    dispatch(setFeatures(features[0].properties))
                    if (features[0].geometry.type === 'Polygon') {
                        let coordenadasArray = [];
                        let latitud = features[0].properties.latitud;
                        let longitud = features[0].properties.longitud;
                        coordenadasArray.push(longitud);
                        coordenadasArray.push(latitud);
                        dispatch(setCoordinates(coordenadasArray))
                    } else if (features[0].geometry.type === 'Point') {
                        let coordenadas = features[0].geometry.coordinates;
                        dispatch(setCoordinates(coordenadas))
                    }
                } else {
                    dispatch(setFeatures([]))
                    dispatch(setCoordinates({}))
                }
            } else { dispatch(setFeatures([])); dispatch(setCoordinates({})); }
        });

        map.on('draw.create', (e) => beforeCreatePolygon(e, map, draw));
        map.on('draw.update', (e) => beforeCreatePolygon(e, map, draw));

        map.on('click', 'gl-draw-polygon-fill-inactive.cold', function (e) {
            const features = map.queryRenderedFeatures(e.point, { layers: ['gl-draw-polygon-fill-inactive.cold'] });
            // console.log("Features ", features)
            if (features.length) {
                const clickedPolygon = features[0];
                const id_polygon_selected = clickedPolygon.properties.id;
                const polygon_selected = polygonsStorage.current.filter(poly => {
                    if (poly.draw_id) return poly.draw_id === id_polygon_selected;
                    else return poly.id === id_polygon_selected;
                })[0];

                createPolygon(map, polygon_selected)
            }
        });

        map.on('draw.delete', (e) => {
            const polygon = e.features[0]; //? obtengo el poligono eliminado
            enabledPoints(map, polygon.id);
            deleteUserAndRoute(polygon.id);
            deletePolygonStorage(polygon, map);
        });

    }

    const getLayersVisiblesInMap = visiblePointLayers;
    const beforeCreatePolygon = (e, map, draw) => {
        const polygon = e.features[0];
        if (!polygon) return;
        const status = getLayersVisiblesInMap(map);
        if (status.status !== 1) {
            const previous = polygonsStorage.current.find(item => (item.draw_id ?? item.id) === polygon.id);
            if (previous) draw.add({type:'Feature',id:polygon.id,geometry:{type:'Polygon',coordinates:previous.coordenadas},properties:{}});
            else draw.delete(polygon.id);
            return alert(status.message);
        }
        createPolygon(map,polygon);
    };

    // const createPolygon = (map, polygon) => {
    //     if (!polygon) return;
    //     setShowModalInfoPolygon(true);
    //     if (!polygon.area) {
    //         const layers_in_map = getLayersVisiblesInMap(map);
    //         if (layers_in_map.status === 0) {
    //             alert("No hay ningun layer prendido")
    //             return;
    //         }
    //         const features_layer = map.getSource(layers_in_map.layers_visibles[0].source)._data.features;
    //         const area = turf.area(polygon);
    //         const pointsInPolygon = features_layer.filter(point => turf.booleanPointInPolygon(point, polygon));

    //         const data_polygon = {
    //             id: polygon.id, number_points: pointsInPolygon.length, points: pointsInPolygon,
    //             area: `${((area / 1000000)).toFixed(2)} km2`, coordenadas: polygon.geometry.coordinates
    //         }
    //         setLastPolygonCreated(data_polygon);
    //         return;
    //     }
    //     setLastPolygonCreated(polygon);
    // }

    const createPolygon = (map, polygon) => {
        if (!polygon) return;
        //setShowModalInfoPolygon(true);

        if (!polygon.area) {
            const layers_in_map = getLayersVisiblesInMap(map);
            if (layers_in_map.status !== 1) {
                alert("No hay ningun layer prendido");
                return;
            }
            const sourceName = layers_in_map.layers_visibles[0].source;
            const features_layer = map.getSource(sourceName)?._data?.features || [];

            if (!features_layer || features_layer.length === 0) {
                console.warn("No se encontraron features en la fuente:", sourceName);
                return;
            }

            const area = turf.area(polygon);

            const pointsInPolygon = features_layer.filter(point => {
                if (!point.geometry || !point.geometry.coordinates) return false;
                try {
                    return turf.booleanPointInPolygon(point, polygon);
                } catch (err) {
                    return false;
                }
            });

            const distinctFeatures = uniqueFeatures(pointsInPolygon);

            const data_polygon = {
                id: polygon.id,
                number_points: distinctFeatures.length,
                points: distinctFeatures,
                area: `${((area / 1000000)).toFixed(2)} km2`,
                coordenadas: polygon.geometry.coordinates
            };

            setLastPolygonCreated(data_polygon);
            return;
        }
        setLastPolygonCreated(polygon);
    };


    const addPolygonStorage = (polygon) => {
        const key = polygon.draw_id ?? polygon.id;
        const previous = polygonsCreated.find(item => (item.draw_id ?? item.id) === key);
        const combined = {...previous,...polygon,id:previous?.id ?? polygon.id,
            ...(previous?.draw_id ? {draw_id:previous.draw_id} : {})};
        const others = polygonsCreated.filter(item => (item.draw_id ?? item.id) !== key);
        polygonsStorage.current = [...others,combined];
        dispatch(setPolygonsCreated(polygonsStorage.current));
    };

    const deletePolygonStorage = (polygon) => {
        const new_polygons = polygonsStorage.current.filter(poly => {
            if (poly.draw_id) return poly.draw_id !== polygon.id;
            return poly.id !== polygon.id;
        });
        polygonsStorage.current = new_polygons;
        dispatch(setPolygonsCreated(new_polygons));
    }

    const disabledPoints = (map, polygon_id) => {
        const polygon = drawMap?.get(polygon_id);
        if (!polygon) return false;
        const layers_in_map = getLayersVisiblesInMap(map);
        if (layers_in_map.status !== 1) { alert(layers_in_map.message); return false; }
        const source = layers_in_map.layers_visibles[0].source;
        const layer = layers_in_map.layers_visibles[0].id;
        const color = layers_in_map.layers_visibles[0].paint['circle-color'];

        const points = mapRef.current.getSource(source)._data.features;

        // Crea un nuevo array de features con las propiedades modificadas
        const newPoints = points.map(point => {
            if (turf.booleanPointInPolygon(point, polygon)) {
                return {
                    ...point,
                    properties: {
                        ...point.properties,
                        disabled: true,
                        pid: polygon.id
                    }
                };
            }
            return point;
        });

        // Actualizar la fuente de datos para reflejar los cambios
        mapRef.current.getSource(source).setData({
            type: 'FeatureCollection',
            features: newPoints,
        });

        // Cambiar el estilo de los puntos deshabilitados
        mapRef.current.setPaintProperty(layer, 'circle-color', [
            'case',
            ['boolean', ['get', 'disabled'], false],
            '#B0B0B0', // Color gris para puntos deshabilitados
            color  // Color original para puntos activos
        ]);
    }
    const enabledPoints = (map, polygon_id) => {
        const layers_in_map = getLayersVisiblesInMap(map);
        if (layers_in_map.status !== 1) { alert(layers_in_map.message); return false; }
        const source = layers_in_map.layers_visibles[0].source;
        const layer = layers_in_map.layers_visibles[0].id;
        const color_circle = layers_in_map.layers_visibles[0].paint['circle-color'];
        let color;
        if (color_circle[0] === 'case') {
            color = color_circle[3];
        } else {
            color = color_circle
        }

        const points = mapRef.current.getSource(source)._data.features;
        const restoredPoints = points.map(point => {
            if (point.properties.pid !== polygon_id) return point;
            const properties = {...point.properties,disabled:false}; delete properties.pid;
            return {...point,properties};
        });
        mapRef.current.getSource(source).setData({type:'FeatureCollection',features:restoredPoints});

        mapRef.current.setPaintProperty(layer, 'circle-color', [
            'case',
            ['==', ['get', 'pid'], polygon_id],
            color,
            color
        ]);
    }

    const quitarDuplicados = uniqueFeatures;

    const deleteUserAndRoute = (polygon_id) => {
        const polygon = polygonsStorage.current.filter(poly => {
            if (poly.draw_id) return poly.draw_id === polygon_id;
            return poly.id === polygon_id
        })[0];
        if (typeof functionDelete.current === 'function') {
            functionDelete.current(polygon);
        }
    }

    const handleExportProject = () => {
        if (!polygonsCreated.length) return alert('No hay polígonos para exportar');
        const data = {type:'FeatureCollection',features:polygonsCreated.map(value => {
            const polygon = {...value}; delete polygon.marker; delete polygon.points;
            return {type:'Feature',geometry:{type:'Polygon',coordinates:polygon.coordenadas},properties:polygon};
        })};
        const url = URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/geo+json'}));
        const link = document.createElement('a'); link.href=url; link.download=`ser0-space-${place_id}.geojson`; link.click();
        setTimeout(() => URL.revokeObjectURL(url),0);
    };

    const handleSaveWorkSpace = (resp) => {
        if (polygonsCreated.length === 0) return alert("No hay poligonos creados");
        setShowModalQuestion(false);

        if (resp) {
            const fecha = new Date();
            const { name, user_id, username, profile_id } = user;
            const layers_in_map = getLayersVisiblesInMap(mapRef.current);
            if (layers_in_map.status === 0) return alert("No hay ningun layer activo en el mapa");
            if (layers_in_map.status === 2) return alert("Hay mas de un layer activo en el mapa")
            const layer = layers_in_map.layers_visibles[0].source;
            const data = {
                project_id: idProject,
                polygons: polygonsCreated,
                layer: layer,
                plaza: plaza,
                user: { name, user_id, username, profile_id },
                fecha: `${fecha.getDate()}-${fecha.getMonth() + 1}-${fecha.getFullYear()} ${fecha.getHours()}:${fecha.getMinutes()}`,
            }
            if (dataProject && dataProject.nombre) {
                const { nombre, descripcion } = dataProject;
                setDataProject({ ...data, nombre, descripcion });
            } else setDataProject(data);

            setShowModalSaveProject(true);
        }

    }


    const cleanAllPolygons = () => {
        // console.log(polygonsStorage.current);
        (polygonsStorage.current || []).forEach(polygon => {
            if (polygon.marker) polygon.marker.remove();
            if (polygon.distancia && polygon.distancia !== '' && polygon.distancia !== undefined) {
                if (mapRef.current.getLayer(`route-${polygon.id}`)) {
                    mapRef.current.removeLayer(`route-${polygon.id}`);
                    mapRef.current.removeSource(`route-${polygon.id}`);
                }
                if (mapRef.current.getLayer(`route-${polygon.draw_id}`)) {
                    mapRef.current.removeLayer(`route-${polygon.draw_id}`);
                    mapRef.current.removeSource(`route-${polygon.draw_id}`);
                }
            }
        })
        dispatch(setPolygonsCreated([]));
        polygonsStorage.current = [];
        setLastPolygonCreated(null);
        drawMap?.deleteAll();
        setIdProject(crypto.randomUUID()); setDataProject(null);
        dispatch(setFeatures([]));
        dispatch(setCoordinates({}));
    }

    const handleCleanAllPolygons = (resp) => {
        if (polygonsCreated.length === 0) return alert("No hay poligonos creados");
        setShowModalCleanPolygons(false);
        if (resp) cleanAllPolygons();
    }


    return (

        <TemaModulosSero>
        <div style={stylesMap} className="sero-plaza-map">
            <div ref={mapDiv} style={{position:'absolute',inset:0}} />
            {mapError && <Alert severity="error" sx={{position:'absolute',top:16,left:16,right:80,zIndex:101}}
                action={plaza && <Button color="inherit" onClick={() => {setMapError('');setMapAttempt(value => value+1);}}>Reintentar</Button>}>{mapError}</Alert>}

            {showModalQuestion && <ModalQuestion className="sero-tool-shared-modal"
                title="¿Deseas guardar el proyecto?"
                handleRespuesta={handleSaveWorkSpace}
            />}

            {showModalCleanPolygons && <ModalQuestion className="sero-tool-shared-modal"
                title={"¿Estás seguro de que deseas eliminar todos los polígonos, esta acción no se puede deshacer?"}
                handleRespuesta={handleCleanAllPolygons}
            />}

            {showModalPdf && <ModalinfoPolygonPdf
                setShowModal={setShowModalPdf}
                polygon={dataPdf}
            />}

            {showModalSaveProject && <ModalSaveProject
                setShowModal={setShowModalSaveProject}
                dataProject={dataProject}
                setDataProject={setDataProject}
                statusProject={statusProject}
            />}

            {showModalInfoPolygon && <ModalInfoPolygon
                setShowModal={setShowModalInfoPolygon} polygon={lastPolygonCreated}
                setLastPolygonCreated={setLastPolygonCreated}
                polygonsStorage={polygonsStorage}
                disabledPoints={disabledPoints} />}

            {showModalInfoPolygons && <ModalInfoPolygons setShowModal={setShowModalInfoPolygons} draw={drawMap} map={mapRef}
                disablePoints={disabledPoints} enabledPoints={enabledPoints} setLastPolygonCreated={setLastPolygonCreated}
                setFunction={functionDelete} setShowModalPdf={setShowModalPdf} setDataPdf={setDataPdf}
            />}

            {polygonsCreated && polygonsCreated.length > 0 && (
                <div className="sero-map-polygon-toolbar">
                    {showToolPolygons && (
                        <>
                            <Tooltip placement="left-start" title="Nombrar polígono seleccionado">
                                <button className="sero-map-toolbar-button"
                                    onClick={() => setShowModalInfoPolygon(true)} >
                                    {getIcon('AccountCircleIcon', {})}
                                </button>
                            </Tooltip>
                            <Tooltip placement="left-start" title="Lista de polígonos">
                                <button className="sero-map-toolbar-button"
                                    onClick={() => setShowModalInfoPolygons(true)} >
                                    {getIcon('TimelineIcon', {})}
                                </button>
                            </Tooltip>
                            <Tooltip placement="left-start" title="Guardar proyecto nuevo">
                                <button className="sero-map-toolbar-button"
                                    onClick={() => setShowModalQuestion(true)} >
                                    {getIcon('SaveIcon', {})}
                                </button>
                            </Tooltip>
                            <Tooltip placement="left-start" title="Exportar proyecto">
                                <button className="sero-map-toolbar-button"
                                    onClick={handleExportProject} >
                                    {getIcon('BrowserUpdatedIcon', {})}
                                </button>
                            </Tooltip>
                            <Tooltip placement="left-start" title="Borrar todos los poligonos">
                                <button className="sero-map-toolbar-button"
                                    onClick={() => setShowModalCleanPolygons(true)} >
                                    {getIcon('DeleteIcon', { color: '#B42318' })}
                                </button>
                            </Tooltip>
                        </>
                    )}
                    <Tooltip placement="left-start" title="Herramientas de polígonos">
                        <button className="sero-map-toolbar-button"
                            onClick={() => { setShowToolPolygons(!showToolPolygons) }} >
                            {getIcon('DiscountIcon', {})}
                        </button>
                    </Tooltip>
                </div>
            )}

            <div className="sero-map-tools-launcher">
                <Tools key={requestedKey} data={{ polygonsStorage, setShowModalInfoPolygons }} />
            </div>


        </div>
        </TemaModulosSero>

    )

}

export default Mapa