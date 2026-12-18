import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Box,
    TextField,
    MenuItem,
    Typography,
    List,
    ListItemButton,
} from '@mui/material';
import { setFeatures, setCoordinates } from '../../redux/featuresSlice';
import { featureProperties, uniqueFeatures } from './space-runtime';

export default function SearchSpace() {
    const map = useSelector((state) => state.mapa.mapa);
    const layers = useSelector((state) => state.features.layers_activos);
    const dispatch = useDispatch();
    const [layerId, setLayerId] = useState('');
    const [query, setQuery] = useState('');
    const available = layers.filter(
        (layer) => map?.getLayer(String(layer.layer_id))?.type === 'circle',
    );
    const layer = available.find((item) => String(item.layer_id) === layerId);
    const features = layer
        ? map.getSource(layer.name_layer)?._data?.features || []
        : [];
    const normalized = query.trim().toLocaleLowerCase('es-MX');
    const results = normalized
        ? uniqueFeatures(
              features.filter(
                  (feature) =>
                      feature.geometry?.type === 'Point' &&
                      Object.values(featureProperties(feature)).some((value) =>
                          String(value ?? '')
                              .toLocaleLowerCase('es-MX')
                              .includes(normalized),
                      ),
              ),
          ).slice(0, 100)
        : [];
    return (
        <Box className="sero-tool-window">
            <TextField
                select
                fullWidth
                label="Capa cargada"
                value={layerId}
                onChange={(event) => {
                    setLayerId(event.target.value);
                    setQuery('');
                }}
                sx={{ mb: 2 }}
            >
                {available.map((item) => (
                    <MenuItem key={item.layer_id} value={String(item.layer_id)}>
                        {item.etiqueta}
                    </MenuItem>
                ))}
            </TextField>
            <TextField
                fullWidth
                label="Buscar cuenta o información"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                disabled={!layer}
            />
            <Typography color="text.secondary" variant="body2" sx={{ mt: 2 }}>
                La búsqueda usa los datos visibles de la capa. Se muestran hasta
                100 coincidencias.
            </Typography>
            <List>
                {results.map((feature, index) => (
                    <ListItemButton
                        key={index}
                        onClick={() => {
                            dispatch(setFeatures(feature.properties));
                            dispatch(
                                setCoordinates(feature.geometry.coordinates),
                            );
                            map.flyTo({
                                center: feature.geometry.coordinates,
                                zoom: Math.max(map.getZoom(), 16),
                            });
                        }}
                    >
                        {featureProperties(feature).cuenta ||
                            featureProperties(feature).nombre ||
                            `Resultado ${index + 1}`}
                    </ListItemButton>
                ))}
            </List>
            {normalized && !results.length && (
                <Typography color="text.secondary">
                    No se encontraron coincidencias.
                </Typography>
            )}
        </Box>
    );
}
