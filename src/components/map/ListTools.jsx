
// COMPONENTS
import { getIcon } from '../../data/Icons';
import { colores } from '../../tema/seroTheme';



const listTools = [
    {
        title: 'Cambio de color',
        icon: 'ColorLensIcon'
    },
    {
        title: 'Dibujar poligono',
        icon: 'TimelineIcon'
    },
    {
        title: 'Mapa de calor',
        icon: 'FiberSmartRecordIcon'
    },
    {
        title: 'Seguimiento gestores',
        icon: 'GpsFixedIcon'
    },
    {
        title: 'Ruta gestor',
        icon: 'PlaceIcon'
    },
    {
        title: 'Notificación',
        icon: 'NotificationsOutlinedIcon'
    },
    {
        title: 'Filtros',
        icon: 'FilterAltIcon'
    },
        {
        title: 'Buscar',
        icon: 'Searchicon'
    },
    {
        title: 'Proyectos',
        icon: 'LaptopMacIcon'
    },
    // {
    //     title: 'Actualización',
    //     icon: 'RepeatIcon'
    // },
    // {
    //     title: 'Asignación',
    //     icon: 'DiscountIcon'
    // }
]


const ListTools = ({ handleCheckTool }) => {


    return (
        <>
            <div className="sero-map-tools-grid">

                {listTools.length > 0 && listTools.map((tool, index) => (
                    <button key={index} className="sero-map-tool-option"
                        onClick={() => handleCheckTool(tool.title)}
                    >
                        {getIcon(tool.icon, { fontSize: '24px', color: colores.marino })}
                        {tool.title}
                    </button>
                ))}

            </div>
        </>
    )
}

export default ListTools