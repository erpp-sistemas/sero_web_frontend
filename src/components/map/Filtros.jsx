import PropTypes from 'prop-types';
import { useState } from 'react';
import { Autocomplete, Checkbox, TextField, createFilterOptions } from '@mui/material';
import { getIcon } from '../../data/Icons';
import { useSelector, useDispatch } from 'react-redux';
import { setFiltrosActivos } from '../../redux/featuresSlice';
import Spinner from './Spinner';
import { featureProperties, sourceData, applySpaceFilter, clearSpaceFilter, spaceRuntime } from './space-runtime';

const filterOptions = createFilterOptions();

const Filtros = ({ data }) => {

    const {
        filtersSelected, setFiltersSelected, dataFiltered, setDataFiltered,
        setShowTools
    } = data;

    const dispatch = useDispatch();
    const features = useSelector((state) => state.features);

    const mapa_activo = useSelector((state) => state.mapa)
    const { layers_activos } = features;

    const [idLayerSelected, setIdLayerSelected] = useState('0');
    const [layerSelected, setLayerSelected] = useState({});
    const [sourceId, setSourceId] = useState('');
    const [fields, setFields] = useState([]);
    const [fieldsSelected, setFieldsSelected] = useState([]);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState([]);
    const [showSpinner, setShowSpinner] = useState(false);


    const handleLayerSelected = (e) => {
        if (e.target.value !== '0') {

            const value = e.target.value;
            setIdLayerSelected(value)

            const is_visible = isVisibleLayer(value.toString());
            if (!is_visible) return alert("El layer no esta visible en el mapa!!!!");

            setShowSpinner(true)
            setSourceId(getSourceLayer(value));
            const layer_selected = layers_activos.filter(layer => layer.layer_id == value)[0];
            setLayerSelected(layer_selected);
            if (!layer_selected) { setShowSpinner(false); return alert('La capa seleccionada ya no está disponible'); }
            setShowFilters(false); setFieldsSelected([]); setFilters([]); setFiltersSelected({});
            getFieldsLayer(layer_selected);

        }
    }

    const isVisibleLayer = (layer_id) => {
        if (!mapa_activo.mapa?.getLayer(String(layer_id))) return false;
        const visibility = mapa_activo.mapa.getLayoutProperty(String(layer_id), 'visibility');
        return visibility !== 'none';
    }

    const getSourceLayer = (layer_id) => {
        const layer = mapa_activo.mapa.getLayer(layer_id);
        if (layer) {
            return layer.source;
        } else {
            console.error("Layer no encontrado");
            return null;
        }
    }

    const getFieldsLayer = (layer) => {
        try {
            const collection = sourceData(mapa_activo.mapa,layer.name_layer);
            const first = collection?.features?.[0];
            setFields(first ? Object.keys(featureProperties(first)).filter(field => !['fecha_filter','data_json'].includes(field)) : []);
            if (!first) alert('La capa no contiene datos para filtrar');
        } catch { alert('No se pudieron consultar los campos de esta capa'); }
        finally { setShowSpinner(false); }
    };

    const handleField = (field) => {
        setFieldsSelected(previous => previous.includes(field)
            ? previous.filter(value => value !== field)
            : [...previous, field]);
    };

    const handleAcceptFilters = async () => {
        setShowSpinner(true);
        setShowFilters(true)
        const arr = [];
        for (let field of fieldsSelected) {
            const list = getValueUniqueByFieldBySource(field);
            arr.push({ [field]: list.sort() })
        }
        setFilters(arr)
        setShowSpinner(false);
    }

    const handleCleanSelection = () => {
        setFiltersSelected({});
        setFilters([]);
        setShowFilters(false);
        setFieldsSelected([]);
    }


    const getValueUniqueByFieldBySource = (field) => {
        const features = sourceData(mapa_activo.mapa,sourceId)?.features || [];
        return [...new Set(features.map(feature => featureProperties(feature)[field])
            .filter(value => value !== undefined).map(value => String(value)))];
    };

    const handleChangeFilterValue = (field, values) => {
        setFiltersSelected(previous => ({ ...previous, [field]: values }));
    };

    const handleApplyFilters = () => {
        try {
            applySpaceFilter(mapa_activo.mapa,sourceId,filtersSelected);
            dispatch(setFiltrosActivos({layerId:sourceId,filtros:filtersSelected}));
            setDataFiltered(previous => [...previous.filter(item => item.layerSelected.name_layer !== layerSelected.name_layer),{layerSelected,data:filtersSelected}]);
            clean(); setShowTools(false);
        } catch (error) { alert(error.message); }
    };
    const handleDeleteFilter = (layer) => {
        clearSpaceFilter(mapa_activo.mapa,layer.name_layer);
        const remaining = [...spaceRuntime(mapa_activo.mapa).filters];
        dispatch(setFiltrosActivos(remaining.length ? {layerId:remaining[0][0],filtros:remaining[0][1]} : {}));
        setDataFiltered(previous => previous.filter(item => item.layerSelected.name_layer !== layer.name_layer));
        clean(); setShowTools(false);
    };

    const clean = () => {
        setIdLayerSelected('0');
        setLayerSelected({});
        setFields([]);
        setFieldsSelected([]);
        setShowFilters(false);
        setFilters([]);
        setFiltersSelected({});
        setSourceId('');
    }


    return (
        <div className="sero-tool-window font-sans">
            <div className="w-full mx-auto flex justify-center items-center flex-col mb-4">

                <div className='sero-tool-group mb-4'>

                    <div className='flex justify-center items-center gap-2 mb-2'>
                        {(getIcon('LayersIcon', { color: 'currentColor', fontSize: '26px' }))}
                        <p className="text-gray-900 text-base text-center font-medium">Seleccione el layer</p>
                    </div>

                    <select value={idLayerSelected} className="w-full py-1 rounded-md text-gray-900 px-2 mb-2" onChange={handleLayerSelected}>
                        <option value={'0'} > -------- </option>
                        {layers_activos.length > 0 && layers_activos.map(layer => (
                            <option key={layer.layer_id} value={layer.layer_id}> {layer.etiqueta} </option>
                        ))}
                    </select>

                    {showSpinner && <Spinner />}

                    {fields.length > 0 && (
                        <>
                            <h1 className="text-base text-gray-900 text-center mt-2">Campos disponibles del layer</h1>
                            <h3 className="text-gray-900 text-center mb-2">Selecciona los campos que necesitas para filtrar</h3>
                        </>
                    )}

                    <div className="flex flex-wrap justify-center items-center gap-2 w-full">
                        {fields.length > 0 && [...fields].sort().map((field, index) => (
                            <button key={index} disabled={showFilters}
                                aria-pressed={fieldsSelected.includes(field)}
                                style={{ background: fieldsSelected.includes(field) ? '#EAF0F8' : '#FFFFFF' }} id={field}
                                onClick={() => handleField(field)} className="sero-tool-filter-field">
                                {field.replaceAll('_', ' ')}
                            </button>
                        ))}
                    </div>

                    {fieldsSelected.length > 0 && (
                        <div className='w-full mt-3 flex justify-center gap-4'>
                            {showFilters ? (
                                <button onClick={handleCleanSelection} className="sero-tool-button sero-tool-danger">
                                    Limpiar selección
                                </button>
                            ) : (
                                <button onClick={handleAcceptFilters} className="sero-tool-button sero-tool-primary">
                                    Aceptar
                                </button>
                            )}
                        </div>
                    )}
                </div>

                {showFilters && filters.length === 0 && showSpinner && <Spinner />}

                {showFilters && (
                    <div className='sero-tool-group'>
                        {filters.map(filter => {
                            const field = Object.keys(filter)[0];
                            const selected = filtersSelected[field] || [];
                            return (
                                <div key={field} className="mb-4 w-full">
                                    <Autocomplete
                                        className="sero-tool-filter-values"
                                        multiple
                                        disableCloseOnSelect
                                        fullWidth
                                        options={filter[field]}
                                        filterOptions={filterOptions}
                                        value={selected}
                                        onChange={(_event, values) => handleChangeFilterValue(field, values)}
                                        getOptionLabel={value => value === '' ? '(Vacío)' : value}
                                        noOptionsText="No hay coincidencias"
                                        clearText="Quitar valores de este campo"
                                        openText="Mostrar valores"
                                        closeText="Cerrar valores"
                                        renderOption={(props, option, { selected: checked }) => (
                                            <li {...props}>
                                                <Checkbox checked={checked} tabIndex={-1}
                                                    disableRipple sx={{ mr: 1 }} />
                                                {option === '' ? '(Vacío)' : option}
                                            </li>
                                        )}
                                        renderInput={params => (
                                            <TextField {...params}
                                                label={field.replaceAll('_', ' ').toUpperCase()}
                                                placeholder="Selecciona o busca valores"
                                                helperText={`${selected.length} seleccionado(s) de ${filter[field].length} valores disponibles en la capa cargada. Puedes escribir para buscar.`}
                                            />
                                        )}
                                    />
                                </div>
                            );
                        })}
                        {filters.length > 0 && (
                            <div className='w-6/12 mt-4 flex justify-center items-center'>
                                <button onClick={handleApplyFilters} className="sero-tool-button sero-tool-primary">
                                    Aplicar filtros
                                </button>
                            </div>
                        )}
                    </div>
                )}


                {/* SI LOS FILTROS ESTAN APLICADOS MOSTRAMOS EL RESUMEN */}
                {dataFiltered.length > 0 && dataFiltered.map(data => (
                    <div key={data.layerSelected.name_layer} className='text-gray-900'>
                        <h1 className="text-center mb-3 text-base font-medium">Filtros aplicados</h1>
                        <h1 className="text-green-600 font-medium"> LAYER: <span className='text-gray-900'> {data.layerSelected.etiqueta} </span></h1>
                        {Object.entries(data.data).map(value => (
                            <h1 key={value[0]} className="text-green-600 font-medium">{value[0].replaceAll('_', ' ').toUpperCase()} :
                                {value[1].length > 0 && value[1].map((val, index) => (
                                    <span key={index} className="text-gray-900"> {val} {index !== value[1].length - 1 ? ' - ' : ''} </span>
                                ))}
                                {value[1].length === 0 && <span className="text-gray-900"> {value[1]} </span>}
                            </h1>
                        ))}
                        <div className="mt-3 w-full flex justify-center">
                            <button onClick={() => handleDeleteFilter(data.layerSelected)} className="text-gray-100 bg-red-600 hover:bg-red-500 px-4 py-1 rounded-md">
                                Quitar Filtro
                            </button>
                        </div>
                    </div>
                ))}

            </div>
        </div>
    )
}

export default Filtros
Filtros.propTypes = {data: PropTypes.object.isRequired};
