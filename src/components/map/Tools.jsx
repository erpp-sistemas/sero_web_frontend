import { useState, forwardRef } from 'react';

// LIBRERIES
import { useSelector } from 'react-redux'
import IconButton from '@mui/material/IconButton'
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Slide from '@mui/material/Slide';
import Modal from '../MaterialUI/Modal'


// COMPONENTS
import { getIcon } from '../../data/Icons';
import { colores } from '../../tema/seroTheme';
import SelectLayer from './SelectLayer';
import TrackingGestor from './TrackingGestor';
import RouteGestor from './RouteGestor';
import Notification from './Notification';
import Filtros from './Filtros';
import ListTools from './ListTools';
import UpdateData from './UpdateData';
import Asignacion from './Asignacion';
import OpenProject from './OpenProject';

const Transition = forwardRef(function Transition(props, ref) {
    return <Slide direction="up" ref={ref} {...props} />;
});

const colors_palette = [
    '#0000ff', '#5f9ea0', '#d2691e', '#008b8b', '#006400', '#8b008b', '#8b0000', '#483d8b', '#2f4f4f', '#ffd600', '#ff69b4', '#f08080', '#add8e6', '#20b2aa', '#32cd32', '#ff00ff', '#800000', '#9370db', '#7b68ee', '#ffdead', '#ffa500', '#afeeee', '#800080', '#4169e1', '#fa8072', '#4682b4', '#40e0d0', '#f5f5f5', '#ffff00', '#9acd32', '#ff0000', '#00fffb',];



export default function AlertDialogSlide( { data } ) {

    const { polygonsStorage, setShowModalInfoPolygons } = data;



    const mapa_activo = useSelector((state) => state.mapa)
    const features = useSelector((state) => state.features)

    const [open, setOpen] = useState(false);
    const [showButtonsHerramientas, setShowButtonsHerramientas] = useState(true)
    const [nombreHerramientaSeleccionada, setNombreHerramientaSeleccionada] = useState('')
    const [idLayerSeleccionado, setIdLayerSeleccionado] = useState(0)
    const [nombreLayerSeleccionado, setNombreLayerSeleccionado] = useState();
    const [showModalCluster, setShowModalCluster] = useState(false)
    const [mapaCalorCreado, setMapaCalorCreado] = useState(false)

    //* TRACKING
    const [startTracking, setStartTracking] = useState(false);
    const [positionsUser, setPositionsUser] = useState([]);
    const [markers, setMarkers] = useState({});
    const [showMarkers, setShowMarkers] = useState(true);

    //* ROUTE
    const [rutaDibujada, setRutaDibujada] = useState(false);
    const [markersRoute, setMarkersRoute] = useState([]);
    const [gestorSeleccionado, setGestorSeleccionado] = useState({});
    const [fechaSeleccionada, setFechaSeleccionada] = useState('');

    //* FILTERS
    const [dataFiltered, setDataFiltered] = useState([]);
    const [filtersSelected, setFiltersSelected] = useState({});

    //* OPEN PROJECT
    const [projects, setProjects] = useState(null);
    const [allProjects, setAllProjects] = useState(null);
    const [projectsLoaded, setProjectsLoaded] = useState(null);


    const handleClickOpen = () => {
        setOpen(true);
    };

    const handleClose = () => {
        setOpen(false);
        setShowButtonsHerramientas(true)
        setNombreHerramientaSeleccionada('')
    };

    const handleButtonHerramienta = (herramienta) => {
        if (herramienta === 'Dibujar poligono') {
            if (features) {
                features.draw.changeMode('draw_polygon');
                setOpen(false);
                return
            }
        }

        setShowButtonsHerramientas(false)
        setNombreHerramientaSeleccionada(herramienta)
    }

    const handleChangeColor = (color) => {
        mapa_activo.mapa.setPaintProperty(idLayerSeleccionado, 'circle-color', color)
    }


    const handleActivaCluster = async () => {
        const layer = features.layers_activos.filter(l => l.layer_id == idLayerSeleccionado)[0];
        setNombreLayerSeleccionado(layer.etiqueta)
        if (mapa_activo.mapa.getLayer(layer.layer_id.toString())) {
            if (mapa_activo.mapa.getLayoutProperty(layer.layer_id.toString(), 'visibility') === 'visible') {
                setOpen(false)
                setShowModalCluster(true)
                await generateClusterMap(layer)
                setShowButtonsHerramientas(true)
                setShowModalCluster(false)
                setMapaCalorCreado(true)
            } else {
                alert("El layer debe de estar prendido")
            }
        } else {
            alert("El layer no esta cargado")
        }
    }

    const generateClusterMap = async (layer) => {
        const { mapa: active_map } = mapa_activo;

        if (active_map.getLayer(layer.layer_id.toString())) {
            turnOffLayer(layer.layer_id);

            const data = mapa_activo.mapa.getSource(layer.name_layer)._data;
            const hasTotal = data.features && data.features.some(f => f.properties && f.properties.total !== undefined);

            active_map.addSource(`cluster-${layer.name_layer}`, {
                type: 'geojson',
                data: data,
                cluster: true,
                clusterMaxZoom: 16,
                clusterRadius: 30,
                ...(hasTotal && { clusterProperties: { "sum": ["+", ["get", "total"]] } })
            });

            active_map.addLayer({
                id: `clusters_${layer.layer_id.toString()}`,
                type: 'circle',
                source: `cluster-${layer.name_layer}`,
                filter: ['has', 'point_count'],
                paint: {
                    'circle-color': ['step', ['get', 'point_count'], '#51bbd6', 200, '#75f183', 750, '#dde25c'],
                    'circle-radius': ['step', ['get', 'point_count'], 20, 200, 30, 750, 40]
                }
            });

            active_map.addLayer({
                id: `cluster-total_${layer.layer_id.toString()}`,
                type: 'symbol',
                source: `cluster-${layer.name_layer}`,
                filter: ['has', 'point_count'],
                'layout': {
                    'text-field': hasTotal
                        ? [
                            'concat',
                            ['format', ['get', 'point_count_abbreviated'], { 'font-scale': 0.3 }, '\n', {}],
                            ['number-format', ['get', 'sum'], { 'locale': 'en', 'style': 'currency', 'max-fraction-digits': 2 }]
                        ]
                        : ['get', 'point_count_abbreviated'],
                    'text-size': 12,
                }
            });
        }
    }

    const turnOffLayer = (layer_id) => mapa_activo.mapa.setLayoutProperty(layer_id.toString(), 'visibility', 'none');

    const turnOnLayer = (layer_id) => mapa_activo.mapa.setLayoutProperty(layer_id.toString(), 'visibility', 'visible');

    const handleDisableCluster = () => {

        const layer = features.layers_activos.filter(l => l.layer_id == idLayerSeleccionado)[0];
        if (mapa_activo.mapa.getLayer(layer.layer_id.toString())) {
            mapa_activo.mapa.removeLayer(`clusters_${layer.layer_id.toString()}`);
            mapa_activo.mapa.removeLayer(`cluster-total_${layer.layer_id.toString()}`);
        }
        if (mapa_activo.mapa.getSource(`cluster-${layer.name_layer}`)) {
            mapa_activo.mapa.removeSource(`cluster-${layer.name_layer}`)
            setNombreLayerSeleccionado('');
            setIdLayerSeleccionado(0);
            setMapaCalorCreado(false);
        }
        turnOnLayer(layer.layer_id);

    }


    const handleBackTools = () => {
        setShowButtonsHerramientas(true);
        setNombreHerramientaSeleccionada('');
    }

    return (
        <>
            {showModalCluster && (<Modal className="sero-tool-shared-modal" title={'Generando mapa de calor'.toUpperCase()} />)}
            <IconButton aria-label="Herramientas del mapa" title="Herramientas del mapa" onClick={handleClickOpen}>
                {getIcon('GridViewIcon', { color: colores.marino, fontSize: '24px' })}
            </IconButton>
            <Dialog
                className="sero-map-tools-dialog"
                open={open}
                TransitionComponent={Transition}
                keepMounted
                onClose={handleClose}
                aria-describedby="alert-dialog-slide-description"
                sx={{ width: '100%', height: '100%' }}
                fullWidth={true}
                maxWidth={'sm'}
            >
                <DialogTitle sx={{ backgroundColor: colores.blanco, color: colores.tinta, p: 3, fontSize: 22, fontWeight: 300, borderBottom: `1px solid ${colores.linea}` }}>
                    {showButtonsHerramientas && <div>Herramientas del mapa</div>}
                    {!showButtonsHerramientas && (
                        <>
                            <div className="flex items-center gap-4">
                                <button className="sero-tool-back" aria-label="Volver a herramientas" onClick={handleBackTools}>
                                    {getIcon('ArrowBackIcon', {})}
                                </button>
                                <h1 className="font-normal">{nombreHerramientaSeleccionada}</h1>
                            </div>
                            <div className="sero-map-tools-divider"></div>
                        </>
                    )}
                </DialogTitle>


                <DialogContent sx={{ backgroundColor: colores.blanco, color: colores.tinta, p: { xs: 2, sm: 3 }, minHeight: 300 }}>
                    {showButtonsHerramientas && <ListTools handleCheckTool={handleButtonHerramienta} />}

                    {nombreHerramientaSeleccionada === 'Cambio de color' && (
                        <div className="sero-tool-window">
                            <SelectLayer features={features} setIdLayerSeleccionado={setIdLayerSeleccionado} />
                            <div className="sero-tool-color-palette">
                                {colors_palette.map(color => (
                                    <button onClick={() => handleChangeColor(color)} key={color} className="sero-tool-color-swatch" title={color} style={{ backgroundColor: color }}></button>
                                ))}
                            </div>
                        </div>
                    )}

                    {nombreHerramientaSeleccionada === 'Mapa de calor' && !showButtonsHerramientas && (
                        <div className="sero-tool-window">
                            {!mapaCalorCreado && <SelectLayer features={features} setIdLayerSeleccionado={setIdLayerSeleccionado} />}

                            {mapaCalorCreado && showButtonsHerramientas === false && (
                                <p className='m-3 text-center inline-block text-gray-900 text-base font-semibold'>
                                    Capa creada - <span className='inline-block mt-2 ml-1 font-normal'> {nombreLayerSeleccionado} </span>
                                </p>
                            )}

                            {mapaCalorCreado === false && showButtonsHerramientas === false && (
                                <button
                                    className="sero-map-dialog-primary"
                                    onClick={handleActivaCluster}
                                >
                                    {getIcon('BlurLinearIcon', {})}
                                    Generar
                                </button>
                            )}

                            {mapaCalorCreado === true && showButtonsHerramientas === false && (
                                <button className="sero-map-dialog-danger" onClick={handleDisableCluster} >
                                    {getIcon('DeleteIcon', {})}
                                    Quitar
                                </button>
                            )}
                        </div>
                    )}

                    {nombreHerramientaSeleccionada === 'Seguimiento gestores' && showButtonsHerramientas === false && (
                        <TrackingGestor data={{
                            startTracking, setStartTracking, positionsUser, setPositionsUser,
                            markers, setMarkers, showMarkers, setShowMarkers,
                            setShowTools: setOpen
                        }} />
                    )}

                    {nombreHerramientaSeleccionada === 'Ruta gestor' && showButtonsHerramientas === false && (
                        <RouteGestor data={{
                            rutaDibujada, setRutaDibujada, markersRoute, setMarkersRoute,
                            gestorSeleccionado, setGestorSeleccionado, fechaSeleccionada, setFechaSeleccionada,
                            setShowTools: setOpen
                        }} />
                    )}

                    {nombreHerramientaSeleccionada === 'Notificación' && showButtonsHerramientas === false && (
                        <Notification data={{
                            setShowModal: setShowButtonsHerramientas,
                            setShowTools: setOpen
                        }} />
                    )}

                    {nombreHerramientaSeleccionada === 'Filtros' && showButtonsHerramientas === false && (
                        <Filtros data={{
                            dataFiltered, setDataFiltered, filtersSelected, setFiltersSelected,
                            setShowTools: setOpen
                        }} />
                    )}

                    {nombreHerramientaSeleccionada === 'Proyectos' && showButtonsHerramientas === false && (
                        <OpenProject data={{
                            setShowTools: setOpen,
                            projects, setProjects,
                            allProjects, setAllProjects,
                            projectsLoaded, setProjectsLoaded,
                            polygonsStorage, setShowModalInfoPolygons
                        }} />
                    )}

                    {nombreHerramientaSeleccionada === 'Actualización' && showButtonsHerramientas === false && (
                        <UpdateData />
                    )}

                    {nombreHerramientaSeleccionada === 'Asignación' && showButtonsHerramientas === false && (
                        <Asignacion data={{}} />
                    )}

                </DialogContent>

            </Dialog>
        </>
    );
}

