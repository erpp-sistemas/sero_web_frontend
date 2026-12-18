import { useEffect, useState, useRef } from "react"
import { ProSidebar, Menu, MenuItem } from "react-pro-sidebar"
import { Box, IconButton, Alert, Button, Skeleton } from "@mui/material"
import "react-pro-sidebar/dist/css/styles.css"
import { getServicesMapByIdPlaza, getLayersMapByIdPlaza } from '../../services/map.service'
import { colores } from "../../tema/seroTheme"
import TemaModulosSero from "../../tema/TemaModulosSero"
import "../map/mapa-plaza.css"
import { useSelector } from 'react-redux'
import { useDispatch } from 'react-redux'
import { setDialog } from '../../redux/dialogSlice'
import { setLayersActivos, setCargarLayer } from '../../redux/featuresSlice'
import MenuOutlinedIcon from "@mui/icons-material/MenuOutlined"
import SeroOscuro from '../../assets/ser0_space_fondoclaro.png'
import { Marker } from "mapbox-gl";

import ModalDate from '../../components/modals/ModalDate';


// COMPONENTS
import InformacionSidebar from '../../components/map/InformacionSidebar';

import { getDataGeoserver } from '../../api/geoserver';
import { spaceRuntime, updateSpaceSource, datedLayerUrl, waitForSpaceMap } from '../../components/map/space-runtime';

const readCatalogLayer = async (url, range, placeId) => {
    const response = await getDataGeoserver(datedLayerUrl(url,range),placeId);
    if (response.data?.type !== 'FeatureCollection' || !Array.isArray(response.data.features)) throw Error('El servicio no devolvió datos geográficos válidos');
    return response.data;
};

const SidebarMap = () => {

    const dispatch = useDispatch();
    const mapa_seleccionado = useSelector((state) => state.plaza_mapa);
    const messages = useSelector((state) => state.webSocket.messages);
    const mapa_activo = useSelector((state) => state.mapa)
    const dialog_mapa = useSelector((state) => state.dialog);
    const features = useSelector((state) => state.features);



    const [isCollapsed, setIsCollapsed] = useState(false);
    const [serviciosMapa, setServiciosMapa] = useState([]);
    const [layersMapa, setLayersMapa] = useState([]);
    const [catalogStatus, setCatalogStatus] = useState('loading');
    const [catalogAttempt, setCatalogAttempt] = useState(0);
    const [layerError, setLayerError] = useState('');
    const [nombreServicioActivo, setNombreServicioActivo] = useState('');
    const [idServicioActivo, setIdServicioActivo] = useState(0);
    const marker = useRef(null);

    const [showModalDate, setShowModalDate] = useState(false);
    const [layerSelected, setLayerSelected] = useState({});


    const fillCartografia = (servicio) => {
        if (!servicio) return;
        const id = document.getElementById(servicio.service_id.toString());
        if (id) {
            if (id) id.style.color = colores.marino
            setNombreServicioActivo(servicio.etiqueta)
            putLayersByIdServicio(servicio.service_id)
        }
    }

    useEffect(() => {
        const map = mapa_activo.mapa;
        if (!map || !messages.length) return;
        let active = true;
        const timer = setTimeout(async () => {
            const state = spaceRuntime(map);
            for (const layer of state.layers.values()) {
                if (!active || state.disposed) break;
                try {
                    const data = await readCatalogLayer(layer.url_geoserver, layer.filtro_fecha, mapa_seleccionado.place_id);
                    if (active && !state.disposed) updateSpaceSource(map, layer.name_layer, data);
                } catch { if (active && !state.disposed) setLayerError('No se pudo actualizar una capa. Se conservan los datos anteriores.'); }
            }
        }, 2000);
        return () => { active = false; clearTimeout(timer); };
    }, [messages, mapa_activo.mapa, mapa_seleccionado.place_id]);

    useEffect(() => {
        let active = true;
        const placeId = mapa_seleccionado.place_id;
        setIsCollapsed(window.innerWidth <= 450);
        setServiciosMapa([]);
        setLayersMapa([]);
        setNombreServicioActivo('');
        setIdServicioActivo(0);
        setCatalogStatus('loading');
        if (!placeId) return;
        const loadData = async () => {
            try {
                const [services, layers] = await Promise.all([
                    getServicesMapByIdPlaza(placeId), getLayersMapByIdPlaza(placeId),
                ]);
                if (!active) return;
                setServiciosMapa(services);
                setLayersMapa(layers);
                setCatalogStatus(services.length || layers.length ? 'ready' : 'empty');
                if (!services.length && !layers.length) setIsCollapsed(false);
            } catch (error) {
                if (!active) return;
                const status = error.response?.status;
                setIsCollapsed(false);
                setCatalogStatus([401, 403].includes(status) ? 'forbidden'
                    : error.response?.data?.code === 'MAP_CATALOG_UNAVAILABLE' ? 'unavailable' : 'error');
            }
        };
        loadData();
        return () => { active = false; };
    }, [mapa_seleccionado.place_id, catalogAttempt]);

    useEffect(() => {
        if (serviciosMapa.length > 0) {
            serviciosMapa.forEach(servicio => {
                if (servicio.service_id === 7) fillCartografia(servicio);
            })
        }
    }, [serviciosMapa]);

    useEffect(() => {
        marker.current?.remove(); marker.current = null;
        const coordinates = features.coordinates;
        if (mapa_activo.mapa && Array.isArray(coordinates) && coordinates.length === 2 && coordinates.every(value => Number.isFinite(Number(value))) && Math.abs(Number(coordinates[0])) <= 180 && Math.abs(Number(coordinates[1])) <= 90) {
            marker.current = new Marker({color:colores.marino}).setLngLat(coordinates.map(Number)).addTo(mapa_activo.mapa);
        }
        return () => { marker.current?.remove(); marker.current = null; };
    }, [features.coordinates,mapa_activo.mapa]);

    const putLayersByIdServicio = (id_servicio) => {
        const layers_a = layersMapa.filter(layer => id_servicio === layer.servicio_id)
        dispatch(setLayersActivos(layers_a))
        layers_a.forEach(layer => {
            const element = document.getElementById(layer.name_layer);
            if (element) element.style.display = 'block';
        })
        layersMapa.filter(layer => id_servicio !== layer.servicio_id).forEach(l => {
            const element = document.getElementById(l.name_layer);
            if (element) element.style.display = 'none';
        })
    }

    const handleServicioIcon = (servicio) => {
        putLayersByIdServicio(servicio.service_id)
        setNombreServicioActivo(servicio.etiqueta)
        setIdServicioActivo(servicio.service_id)
        changeColorServicioIcon(servicio.service_id)
    }

    const changeColorServicioIcon = (id_servicio) => {
        const id = document.getElementById(id_servicio.toString())
        if (id) id.style.color = colores.marino
        serviciosMapa.forEach(servicio => {
            if (servicio.service_id !== id_servicio) {
                const element = document.getElementById(servicio.service_id.toString());
                if (element) element.style.color = colores.texto2
            }
        })
    }

    const handleLayer = async (layer) => {
        const existsLayerInMap = isLayerInMap(layer);
        if (!existsLayerInMap) {
            setLayerSelected(layer);
            if (!layer.is_large) {
                putDispatchDialog();
                await processLoadLayerMap(layer);
                return;
            }
            if (layer.is_large) return setShowModalDate(true);
        }
        if (existsLayerInMap) {
            if (mapa_activo.mapa.getLayoutProperty(String(layer.layer_id), 'visibility') === 'visible' || mapa_activo.mapa.getLayoutProperty(String(layer.layer_id), 'visibility') === undefined) {
                mapa_activo.mapa.setLayoutProperty(String(layer.layer_id), 'visibility', 'none')
                mapa_activo.mapa.setFilter(String(layer.layer_id), null)
                changeColorLayer(layer.name_layer, colores.blanco)
            } else {
                const find_cluster = handleCheckClusterInMap(layer);
                if (find_cluster) return alert("Desactiva el mapa de calor para apagar este layer");

                mapa_activo.mapa.setLayoutProperty(String(layer.layer_id), 'visibility', 'visible')
                changeColorLayer(layer.name_layer, colores.seleccion)
            }
        }
    }

    const handleCheckClusterInMap = (layer) => {
        const sources = mapa_activo.mapa.getStyle().sources;
        const name_cluster = `cluster-${layer.name_layer}`;
        const find_cluster = Object.keys(sources).find(sourceID => sourceID === name_cluster);
        return find_cluster;
    }

    const handleRespModalQuestion = async (res) => {

        if (!res) return setShowModalDate(false);
        if (res) {
            if ("periodoInicial" in res) {
                const { periodoInicial, periodoFinal } = res;
                const new_layer = {
                    ...layerSelected,
                    filtro_fecha: { periodoInicial, periodoFinal },
                    layer_id: `${layerSelected.layer_id}-${periodoInicial}_${periodoFinal}`,
                    etiqueta: `${layerSelected.etiqueta} de ${periodoInicial} al ${periodoFinal}`,
                    name_layer: `${layerSelected.name_layer}-${periodoInicial}_${periodoFinal}`,
                    is_large: 0
                };
                const existing = layersMapa.find(item => String(item.layer_id) === new_layer.layer_id);
                if (existing) { await handleLayer(existing); setShowModalDate(false); return; }
                dispatch(setLayersActivos([...features.layers_activos, new_layer]));
                setLayersMapa(current => [...current, new_layer]);
                putDispatchDialog();
                await processLoadLayerMap(new_layer, { periodoInicial, periodoFinal });
                setShowModalDate(false);
                return;
            }
            if ("withoutFilter" in res) {
                setShowModalDate(false);
                putDispatchDialog();
                await processLoadLayerMap(layerSelected);
                return;
            }
        }

    }

    const putDispatchDialog = () => {
        dispatch(setDialog({ title: 'Cargando capa...', status: true }))
        dispatch(setCargarLayer(cargarLayerMap));
    }

    const processLoadLayerMap = async (layer, dates_filter = null) => {
        const map = mapa_activo.mapa;
        setLayerError('');
        try {
            await waitForSpaceMap(map);
            if (!['punto','poligono'].includes(layer.tipo)) throw Error('Este tipo de capa no está disponible');
            const data = await cargarFeaturesLayer(layer.url_geoserver, dates_filter || layer.filtro_fecha);
            if (spaceRuntime(map).disposed) return;
            updateSpaceSource(map, layer.name_layer, data);
            if (!map.getLayer(String(layer.layer_id))) {
                map.addLayer({id:String(layer.layer_id),type:layer.tipo === 'poligono' ? 'fill' : 'circle',source:layer.name_layer,
                    minzoom:layer.tipo === 'poligono' ? 6 : 10,maxzoom:layer.tipo === 'poligono' ? 18 : 24,
                    paint:layer.tipo === 'poligono' ? {'fill-color':layer.color,'fill-opacity':layer.opacidad,'fill-outline-color':'rgb(0,0,0)'}
                        : {'circle-radius':['/',7.142857142857142,2],'circle-color':layer.color,'circle-opacity':layer.opacidad,'circle-stroke-width':1,'circle-stroke-color':'#232323'}});
            }
            map.setLayoutProperty(String(layer.layer_id),'visibility','visible');
            spaceRuntime(map).layers.set(String(layer.layer_id),{...layer,filtro_fecha:dates_filter || layer.filtro_fecha});
            changeColorLayer(layer.name_layer, colores.seleccion);
        } catch (error) {
            if (map && !spaceRuntime(map).disposed) setLayerError(error.response?.data?.message || error.message || 'No se pudo cargar la capa');
        } finally { if (map && !spaceRuntime(map).disposed) dispatch(setDialog({title:'',status:false})); }
    };
    const isLayerInMap = (layer) => !!mapa_activo.mapa?.getLayer(String(layer.layer_id));
    const cargarLayerMap = (layer,dates_filter=null) => processLoadLayerMap(layer,dates_filter);
    const changeColorLayer = (name,color) => {
        const element = document.getElementById(name);
        if (element) element.style.backgroundColor = color;
    };
    const cargarFeaturesLayer = (url,range=null) => readCatalogLayer(url,range,mapa_seleccionado.place_id);

    const handleToggleMenu = () => {
        const service_carto = serviciosMapa.filter(servicio => servicio.service_id === idServicioActivo)[0];
        setIsCollapsed(!isCollapsed);
        setTimeout(() => {
            fillCartografia(service_carto);
        }, 200)
    }


    return (
        <TemaModulosSero>
        <Box className="sero-map-sidebar" sx={{ height: '100%' }}>
            {showModalDate && (<ModalDate className="sero-tool-shared-modal" handleRespuesta={handleRespModalQuestion} title={'El layer que desea mostrar contiene mucha información, se recomienda que utilice un rango de fechas para filtrar los datos'} />)}
            <ProSidebar collapsed={isCollapsed} >
                <Menu iconShape="square">
                    {/* LOGO AND MENU ICON */}
                    <MenuItem
                        onClick={handleToggleMenu} icon={isCollapsed ? <MenuOutlinedIcon /> : undefined}
                        style={{ margin: "0 0 24px", color: colores.marino }} >
                        {!isCollapsed && (
                            <div className="flex justify-between items-center">
                                <img src={SeroOscuro} style={{ width: '156px', height: 'auto' }} alt="Ser0 Space" />
                                <IconButton aria-label="Contraer panel del mapa" onClick={handleToggleMenu}>
                                    <MenuOutlinedIcon />
                                </IconButton>
                            </div>
                        )}
                    </MenuItem>

                    {!isCollapsed && layerError && <Alert severity="error" sx={{mx:2,mb:2}}>{layerError}</Alert>}
                    {!isCollapsed && catalogStatus === 'loading' && (
                        <Box role="status" aria-label="Cargando servicios y capas" sx={{ px: 2, pb: 2 }}>
                            <Skeleton height={40} /><Skeleton height={64} /><Skeleton height={40} />
                        </Box>
                    )}
                    {!isCollapsed && ['error', 'unavailable', 'forbidden', 'empty'].includes(catalogStatus) && (
                        <Alert severity={catalogStatus === 'error' ? 'error' : 'info'} sx={{ mx: 2, mb: 2 }}>
                            {catalogStatus === 'unavailable' ? 'La información de servicios y capas de esta plaza no está disponible. Contacta a tu administrador.'
                                : catalogStatus === 'forbidden' ? 'No tienes acceso a los servicios y capas de esta plaza.'
                                    : catalogStatus === 'empty' ? 'Esta plaza aún no tiene servicios ni capas configurados.'
                                        : 'No pudimos cargar los servicios y las capas de esta plaza.'}
                            {['error', 'unavailable'].includes(catalogStatus) && (
                                <Button color="inherit" size="small" onClick={() => setCatalogAttempt(value => value + 1)}>Reintentar</Button>
                            )}
                        </Alert>
                    )}
                    <Box sx={{ px: isCollapsed ? 0 : 2 }}>

                        {!isCollapsed && (
                            <div className="sero-map-sidebar-content">
                                {/* SERVICIOS */}
                                <div className="sero-map-section" >
                                    <div className="sero-map-section-title" >
                                        <h2>Servicios</h2>
                                    </div>
                                    <div className="sero-map-section-body" >
                                        <div className="sero-map-services" >
                                            {serviciosMapa.length > 0 && serviciosMapa.map((servicio) => (
                                                <IconButton sx={{ width: 44, height: 44, border: `1px solid ${colores.linea}`, borderRadius: 1 }} key={servicio.service_id} aria-label={servicio.etiqueta} title={servicio.etiqueta} size="large" onClick={() => handleServicioIcon(servicio)}>
                                                    <i id={servicio.service_id.toString()} style={{ color: colores.texto2 }} className={servicio.icono}></i>
                                                </IconButton>
                                            ))}
                                        </div>
                                        {nombreServicioActivo && <Alert severity="info" variant="standard" icon={false} sx={{
                                            mt: 2, py: 0.5, color: colores.marino, bgcolor: colores.seleccion,
                                            fontWeight: 500, borderRadius: 1, fontSize: 13
                                        }}>
                                            {nombreServicioActivo}
                                        </Alert>}
                                        {dialog_mapa.status && (
                                            <Alert sx={{ marginTop: '5px' }} severity="warning">Cargando capa...</Alert>
                                        )}
                                    </div>
                                </div>
                                {/* LAYERS */}
                                <div className="sero-map-section sero-map-layers" >
                                    <div className="sero-map-section-title" >
                                        <h2>Capas</h2>
                                    </div>
                                    <div className="sero-map-layer-list" >
                                        {layersMapa.length > 0 && layersMapa.map((layer, index) => (
                                            <button className="sero-map-layer-button" id={layer.name_layer} key={index} onClick={() => handleLayer(layer)}>
                                                {layer.etiqueta}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* INFORMACION */}
                                <InformacionSidebar />

                            </div>
                        )}

                    </Box>


                </Menu>
            </ProSidebar>
        </Box>
        </TemaModulosSero>
    )
}

export default SidebarMap