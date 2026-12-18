import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    Box,
    Button,
    TextField,
    MenuItem,
    Typography,
    List,
    ListItemButton,
} from '@mui/material';
import { setFeatures, setCoordinates } from '../../redux/featuresSlice';
import { featureKey, featureProperties } from './space-runtime';

export default function SearchSpace() {
    const map = useSelector((state) => state.mapa.mapa);
    const layers = useSelector((state) => state.features.layers_activos);
    const dispatch = useDispatch();
    const [layerId, setLayerId] = useState('');
    const [query, setQuery] = useState('');
    const [results, setResults] = useState(null);
    const [searching, setSearching] = useState(false);
    const searchId = useRef(0);
    const available = layers.filter(
        (layer) => map?.getLayer(String(layer.layer_id))?.type === 'circle',
    );
    const layer = available.find((item) => String(item.layer_id) === layerId);
    const source = layer ? map.getSource(layer.name_layer)?._data : null;

    useEffect(() => {
        searchId.current += 1;
        setResults(null);
        setSearching(false);
        return () => { searchId.current += 1; };
    }, [map, layerId, source]);

    const resetSearch = () => {
        searchId.current += 1;
        setResults(null);
        setSearching(false);
    };
    const search = async (event) => {
        event.preventDefault();
        const account = query.trim().toLocaleLowerCase('es-MX');
        if (!layer || !account || searching) return;
        const currentSearch = ++searchId.current;
        const found = [];
        const seen = new Set();
        const features = source?.features || [];
        setSearching(true);
        setResults(null);
        // Ceder al navegador antes y durante la búsqueda en capas grandes.
        for (let offset = 0; offset < features.length; offset += 2000) {
            await new Promise((resolve) => setTimeout(resolve, 0));
            if (searchId.current !== currentSearch) return;
            for (let index = offset; index < Math.min(offset + 2000, features.length); index++) {
                const feature = features[index];
                if (feature.geometry?.type !== 'Point') continue;
                const value = String(featureProperties(feature).cuenta ?? '')
                    .trim().toLocaleLowerCase('es-MX');
                if (value !== account) continue;
                const key = featureKey(feature);
                if (seen.has(key)) continue;
                seen.add(key);
                found.push(feature);
                if (found.length === 100) break;
            }
            if (found.length === 100) break;
        }
        if (searchId.current !== currentSearch) return;
        setResults(found);
        setSearching(false);
    };

    return (
        <Box className="sero-tool-window" component="form" onSubmit={search}>
            <TextField
                select
                fullWidth
                label="Capa cargada"
                value={layerId}
                onChange={(event) => {
                    resetSearch();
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
            {!available.length && (
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                    Activa una capa de puntos para buscar una cuenta.
                </Typography>
            )}
            <TextField
                fullWidth
                label="Cuenta completa"
                value={query}
                onChange={(event) => {
                    resetSearch();
                    setQuery(event.target.value);
                }}
                disabled={!layer}
            />
            <Button type="submit" variant="contained" sx={{ mt: 2 }}
                disabled={!layer || !query.trim() || searching}>
                {searching ? 'Buscando…' : 'Buscar'}
            </Button>
            <Typography color="text.secondary" variant="body2" sx={{ mt: 2 }}>
                Escribe la cuenta completa y presiona Buscar o Enter. Se buscan
                coincidencias exactas en los datos visibles de la capa, hasta 100 resultados.
            </Typography>
            <Box role="status" aria-live="polite" sx={{ mt: 2 }}>
                {searching && <Typography color="text.secondary">Buscando coincidencias…</Typography>}
                {results && <Typography color="text.secondary">
                    {results.length ? `${results.length} coincidencia(s).` : 'No se encontraron coincidencias.'}
                </Typography>}
            </Box>
            <List>
                {(results || []).map((feature, index) => (
                    <ListItemButton
                        key={index}
                        onClick={() => {
                            dispatch(setFeatures(feature.properties));
                            dispatch(setCoordinates(feature.geometry.coordinates));
                            map.flyTo({
                                center: feature.geometry.coordinates,
                                zoom: Math.max(map.getZoom(), 16),
                            });
                        }}
                    >
                        {featureProperties(feature).cuenta ?? `Resultado ${index + 1}`}
                    </ListItemButton>
                ))}
            </List>
        </Box>
    );
}
