import PropTypes from 'prop-types';
import { useEffect, useState, forwardRef } from 'react';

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
import Notification from './Notification';
import Filtros from './Filtros';
import ListTools from './ListTools';
import UpdateData from './UpdateData';
import Asignacion from './Asignacion';
import OpenProject from './OpenProject';
import SearchSpace from './SearchSpace';
import { createSpaceHeatmap, removeSpaceHeatmap } from './space-runtime';

const Transition = forwardRef(function Transition(props, ref) {
    return <Slide direction="up" ref={ref} {...props} />;
});

const colors_palette = [
    '#0000ff', '#5f9ea0', '#d2691e', '#008b8b', '#006400', '#8b008b', '#8b0000', '#483d8b', '#2f4f4f', '#ffd600', '#ff69b4', '#f08080', '#add8e6', '#20b2aa', '#32cd32', '#ff00ff', '#800000', '#9370db', '#7b68ee', '#ffdead', '#ffa500', '#afeeee', '#800080', '#4169e1', '#fa8072', '#4682b4', '#40e0d0', '#f5f5f5', '#ffff00', '#9acd32', '#ff0000', '#00fffb',];



export default function AlertDialogSlide( { data } ) {

    const { polygonsStorage, setShowModalInfoPolygons } = data;



    const mapa_activo = useSelector((state) => state.mapa)
    const features = useSelector((state) => state.features)

    const [readyMap, setReadyMap] = useState(null);
    useEffect(() => {
        const map = mapa_activo.mapa;
        if (!map) return;
        const markReady = () => {
            if (map.isStyleLoaded?.() !== false) setReadyMap(map);
        };
        map.on('load', markReady);
        map.on('idle', markReady);
        markReady();
        return () => {
            map.off('load', markReady);
            map.off('idle', markReady);
        };
    }, [mapa_activo.mapa]);
    // Actualizar una fuente no vuelve a bloquear herramientas de un mapa ya inicializado.
    const [open, setOpen] = useState(false);
    const [showButtonsHerramientas, setShowButtonsHerramientas] = useState(true)
    const [nombreHerramientaSeleccionada, setNombreHerramientaSeleccionada] = useState('')
    const [idLayerSeleccionado, setIdLayerSeleccionado] = useState(0)
    const [nombreLayerSeleccionado, setNombreLayerSeleccionado] = useState();
    const [showModalCluster, setShowModalCluster] = useState(false)
    const [mapaCalorCreado, setMapaCalorCreado] = useState(false)
    const [clusterLayer, setClusterLayer] = useState(null)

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
            if (features?.draw && mapa_activo.mapa?.isStyleLoaded?.() !== false) {
                features.draw.changeMode('draw_polygon');
                setOpen(false);
                return
            }
        }

        if (herramienta === 'Dibujar poligono') return alert('Espera a que termine de cargar el mapa');
        setShowButtonsHerramientas(false)
        setNombreHerramientaSeleccionada(herramienta)
    }

    const handleChangeColor = (color) => {
        const layer = mapa_activo.mapa?.getLayer(String(idLayerSeleccionado));
        if (!layer || !['circle','fill'].includes(layer.type)) return alert('Selecciona una capa cargada');
        mapa_activo.mapa.setPaintProperty(String(idLayerSeleccionado), layer.type === 'circle' ? 'circle-color' : 'fill-color', color)
    }


    const handleActivaCluster = async () => {
        const layer = features.layers_activos.filter(l => l.layer_id == idLayerSeleccionado)[0];
        if (!layer || !mapa_activo.mapa) return alert('Selecciona una capa de puntos cargada');
        if (mapaCalorCreado) return alert('Quita primero el mapa de calor actual');
        setNombreLayerSeleccionado(layer.etiqueta)
        if (mapa_activo.mapa.getLayer(layer.layer_id.toString())) {
            if (mapa_activo.mapa.getLayoutProperty(layer.layer_id.toString(), 'visibility') === 'visible') {
                setOpen(false)
                setShowModalCluster(true)
                try {
                    await generateClusterMap(layer);
                    setClusterLayer(layer);
                    setShowButtonsHerramientas(true);
                    setMapaCalorCreado(true);
                } catch { alert('No se pudo generar el mapa de calor'); }
                finally { setShowModalCluster(false); }
            } else {
                alert("El layer debe de estar prendido")
            }
        } else {
            alert("El layer no esta cargado")
        }
    }

    const generateClusterMap = (layer) => createSpaceHeatmap(mapa_activo.mapa,layer);
    const handleDisableCluster = () => {
        if (!clusterLayer || !mapa_activo.mapa) return;
        removeSpaceHeatmap(mapa_activo.mapa,clusterLayer);
        setClusterLayer(null); setMapaCalorCreado(false); setNombreLayerSeleccionado(''); setIdLayerSeleccionado(0);
    };

    const handleBackTools = () => {
        setShowButtonsHerramientas(true);
        setNombreHerramientaSeleccionada('');
    }

    return (
        <>
            {showModalCluster && (<Modal className="sero-tool-shared-modal" title={'Generando mapa de calor'.toUpperCase()} />)}
            <IconButton disabled={!mapa_activo.mapa || readyMap !== mapa_activo.mapa} aria-label="Herramientas del mapa" title="Herramientas del mapa" onClick={handleClickOpen}>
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

                    {nombreHerramientaSeleccionada === 'Buscar' && !showButtonsHerramientas && <SearchSpace />}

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


AlertDialogSlide.propTypes = {data: PropTypes.object.isRequired};
