import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { Link as RouterLink } from 'react-router-dom';
import {
    Alert, Avatar, Box, Button, List, ListItem, ListItemButton, Chip,
    Skeleton, Stack, Typography,
} from '@mui/material';
import ArrowForwardOutlinedIcon from '@mui/icons-material/ArrowForwardOutlined';
import MapOutlinedIcon from '@mui/icons-material/MapOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import { placeByUserIdRequest } from '../../api/place';
import TemaModulosSero from '../../tema/TemaModulosSero';
import { colores } from '../../tema/seroTheme';

const Index = () => {
    const userId = useSelector(state => state.user.user_id);
    const [result, setResult] = useState({ userId: null, status: 'loading', plazas: [] });
    const [attempt, setAttempt] = useState(0);
    // Never display a previous user's plazas while a new session is loading.
    const { status, plazas } = result.userId === userId
        ? result : { status: 'loading', plazas: [] };

    useEffect(() => {
        let active = true;
        setResult({ userId, status: 'loading', plazas: [] });
        if (!userId) {
            setResult({ userId, status: 'forbidden', plazas: [] });
            return;
        }
        const load = async () => {
            try {
                const { data } = await placeByUserIdRequest(userId);
                if (!Array.isArray(data)) throw new Error('Invalid places response');
                if (active) setResult({ userId, status: 'ready', plazas: data });
            } catch (error) {
                if (!active) return;
                const forbidden = [401, 403].includes(error.response?.status);
                setResult({ userId, status: forbidden ? 'forbidden' : 'error', plazas: [] });
            }
        };
        load();
        return () => { active = false; };
    }, [userId, attempt]);

    return (
        <TemaModulosSero>
            <Box sx={{ maxWidth: 1320, mx: 'auto', p: { xs: 2, sm: 3, md: 4 }, color: colores.tinta }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" gap={3}
                    sx={{ pb: 4, mb: 4, borderBottom: `1px solid ${colores.linea}` }}>
                    <Box>
                        <Typography variant="overline" component="p" sx={{ mb: 1 }}>Ser0 Space</Typography>
                        <Typography component="h1" variant="h1" sx={{ mb: 1.5 }}>Mapa de plazas</Typography>
                        <Typography color="text.secondary" sx={{ maxWidth: 520 }}>
                            Tu operación, en el mapa. Abre una de tus plazas para consultar su información geográfica.
                        </Typography>
                    </Box>
                    <Box aria-hidden="true" sx={{ display: { xs: 'none', sm: 'flex' }, flexShrink: 0,
                        width: 96, height: 96, alignItems: 'center', justifyContent: 'center',
                        bgcolor: colores.banda, border: `1px solid ${colores.linea}`, borderRadius: 1 }}>
                        <MapOutlinedIcon sx={{ fontSize: 48, color: colores.marino, strokeWidth: 1 }} />
                    </Box>
                </Stack>

                <Stack direction="row" alignItems="center" justifyContent="space-between" gap={2} sx={{ mb: 3 }}>
                    <Typography component="h2" variant="h2">Tus plazas</Typography>
                    {status === 'ready' && <Chip size="small" label={`${plazas.length.toLocaleString('es-MX')} ${plazas.length === 1 ? 'plaza disponible' : 'plazas disponibles'}`} />}
                </Stack>

                {status === 'loading' && (
                    <Box role="status" aria-label="Cargando plazas" aria-busy="true"
                        sx={{ border: `1px solid ${colores.linea}`, borderRadius: 1 }}>
                        {[0, 1, 2].map(key => (
                            <Stack key={key} direction="row" alignItems="center" gap={2}
                                sx={{ p: 2.5, '&:not(:last-child)': { borderBottom: `1px solid ${colores.linea}` } }}>
                                <Skeleton variant="rounded" width={56} height={56} />
                                <Box sx={{ flex: 1 }}><Skeleton width="50%" height={24} /><Skeleton width="30%" /></Box>
                                <Skeleton width={24} height={24} />
                            </Stack>
                        ))}
                    </Box>
                )}

                {status === 'error' && <Alert severity="error" action={
                    <Button color="inherit" startIcon={<RefreshOutlinedIcon />} onClick={() => setAttempt(value => value + 1)}>Reintentar</Button>
                }>No pudimos cargar tus plazas. Intenta de nuevo.</Alert>}

                {status === 'forbidden' && <Alert severity="info">
                    No tienes acceso a las plazas en esta sesión. Si necesitas acceso, consulta a tu administrador.
                </Alert>}

                {status === 'ready' && plazas.length === 0 && (
                    <Box role="status" sx={{ p: { xs: 3, sm: 6 }, textAlign: 'center', bgcolor: colores.banda,
                        border: `1px solid ${colores.linea}`, borderRadius: 1 }}>
                        <LocationOnOutlinedIcon sx={{ fontSize: 40, color: colores.marino, mb: 2 }} />
                        <Typography component="h3" variant="h3" sx={{ mb: 1 }}>Aún no tienes plazas asignadas</Typography>
                        <Typography color="text.secondary">Cuando tu administrador te asigne una plaza, podrás abrir su mapa desde aquí.</Typography>
                    </Box>
                )}

                {status === 'ready' && plazas.length > 0 && (
                    <List disablePadding aria-label="Plazas disponibles"
                        sx={{ border: `1px solid ${colores.linea}`, borderRadius: 1, bgcolor: colores.blanco }}>
                        {plazas.map(plaza => (
                            <ListItem key={plaza.place_id} disablePadding
                                sx={{ '&:not(:last-child)': { borderBottom: `1px solid ${colores.linea}` } }}>
                                <ListItemButton component={RouterLink} to={`/map/${plaza.place_id}`}
                                    aria-label={`Abrir mapa de ${plaza.name}`}
                                    sx={{ gap: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3 }, py: 2.5,
                                        '&:hover': { bgcolor: colores.banda },
                                        '&.Mui-focusVisible': { outlineOffset: -3 },
                                        '&:hover .space-arrow': { transform: 'translateX(4px)' },
                                        '@media (prefers-reduced-motion: reduce)': { '& .space-arrow': { transition: 'none' } } }}>
                                    <Avatar src={plaza.image || undefined} alt="" variant="square" imgProps={{ loading: 'lazy' }}
                                        sx={{ width: 56, height: 56, p: 0.5, flexShrink: 0, borderRadius: 1,
                                            bgcolor: colores.banda, color: colores.marino, border: `1px solid ${colores.linea}`,
                                            fontSize: 24, fontWeight: 300, '& img': { objectFit: 'contain' } }}>
                                        {plaza.name?.substring(0, 1).toUpperCase() || <LocationOnOutlinedIcon />}
                                    </Avatar>
                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                        <Typography component="h3" variant="h3" sx={{ overflowWrap: 'anywhere' }}>{plaza.name}</Typography>
                                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Información geográfica de la plaza</Typography>
                                    </Box>
                                    <Stack direction="row" gap={1} alignItems="center" sx={{ flexShrink: 0, color: colores.marino }}>
                                        <Typography component="span" sx={{ fontWeight: 500, display: { xs: 'none', sm: 'block' } }}>Abrir mapa</Typography>
                                        <ArrowForwardOutlinedIcon className="space-arrow" sx={{ fontSize: 20, transition: 'transform 150ms' }} />
                                    </Stack>
                                </ListItemButton>
                            </ListItem>
                        ))}
                    </List>
                )}
            </Box>
        </TemaModulosSero>
    );
};

export default Index;
