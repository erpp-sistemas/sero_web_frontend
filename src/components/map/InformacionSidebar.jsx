import { Fragment } from 'react';

import { useSelector } from 'react-redux';
import { colores } from "../../tema/seroTheme";
import { Button } from "@mui/material"

const InformacionSidebar = () => {


    const features = useSelector((state) => state.features);
    const feat = features.features_layer && typeof features.features_layer === 'object' ? features.features_layer : {};

    let data_json = null;
    if (Object.keys(feat).length > 0) {
        if (Object.prototype.hasOwnProperty.call(feat,'data_json')) {
            let object = {};
            try { object = typeof feat.data_json === 'string' ? JSON.parse(feat.data_json) : feat.data_json; }
            catch { object = {}; }
            if (!object || typeof object !== 'object' || Array.isArray(object)) object = {};
            data_json = Object.fromEntries(
                Object.entries(object).filter(([key, value]) => value !== null && value !== '' && !key.includes('id') && !key.includes('latitud') && !key.includes('longitud'))
            );
        }
    }



    return (
        <div className="sero-map-section sero-map-information">
            <div className="sero-map-section-title">
                <h2>Información</h2>
            </div>
            <div key={1} className="sero-map-section-body">

                {data_json && Object.keys(data_json).length > 0 && Object.keys(data_json).sort().map((item, index) => (
                    <Button key={index}
                        sx={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', color: colores.tinta, bgcolor: colores.blanco, px: 0, py: 1, fontWeight: 400, overflowWrap: 'anywhere', borderBottom: `1px solid ${colores.linea}`, borderRadius: 0 }}
                    >
                        {`${item.replaceAll('_', ' ')} : ${data_json[item]}`}
                    </Button>
                ))}

                {Object.keys(feat).length > 0 && (feat.cuenta || feat.municipio || feat.ide || feat.id) && !feat.data_json ? Object.keys(feat).map((f, index) => (
                    <Fragment key={f}>
                        {f !== 'fecha_filter' && f !== 'latitud' && f !== 'longitud' && f !== 'ide' && f !== 'coordenadas' && f !== 'id' && (
                            <Button key={index} sx={{ width: '100%', justifyContent: 'flex-start', textAlign: 'left', color: colores.tinta, bgcolor: colores.blanco, px: 0, py: 1, fontWeight: 400, overflowWrap: 'anywhere', borderBottom: `1px solid ${colores.linea}`, borderRadius: 0 }}>
                                {`${f.replaceAll('_', ' ')} : ${feat[f]}`}
                            </Button>
                        )}
                    </Fragment>
                )) : null}


            </div>
        </div>
    )
}

export default InformacionSidebar