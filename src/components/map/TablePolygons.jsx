
// LIBRERIES
import Tooltip from '@mui/material/Tooltip';
import { CSVLink } from 'react-csv';

// ICONS
import { getIcon } from '../../data/Icons';


const TablePolygons = ({ polygons, setidUserSeleccionado, users, functions, data, nameFile, csvLinkRef }) => {

    return (
        <table key={1} className='w-full px-2 text-gray-900 text-center mt-2'>
            <tr className='bg-gray-700 font-medium text-white'>
                <th className="w-2/12">Nombre</th>
                <th className="w-2/12">Número de puntos</th>
                <th className="w-1/12">Área</th>
                <th className="w-1/12">Distancia</th>
                <th className="w-4/12">Usuario</th>
                <th className="w-2/12">Acciones</th>
            </tr>
            {polygons.map((poly, index) => (
                <tr className="rounded-md" style={index % 2 !== 0 ? { backgroundColor: '#F8FAFD' } : {}}>
                    <td className='py-2'> {poly.name ? poly.name : 'Sin nombre'} </td>
                    <td> {poly.number_points} </td>
                    <td> {poly.area} </td>
                    {poly.distancia && poly.disntancia !== '' && poly.distancia !== undefined ? (
                        <td> {typeof poly.distancia === 'number' ? (poly.distancia).toFixed(2) + ' Km.' : poly.distancia} </td>
                    ) : (
                        <td className="text-red-700 font-medium">No trazada</td>
                    )}
                    <td>
                        {poly.user && (
                            <p className="text-center font-medium">{poly.user.nombre} {poly.user.apellido_paterno} {poly.user.apellido_materno} </p>
                        )}

                        {poly.user && typeof poly.user === 'string' && (
                            <p className="text-center font-medium">{poly.user}</p>
                        )}

                        {!poly.user && (
                            <select name="usuario" id="usuario" className="sero-tool-group text-gray-900 py-1 rounded px-1 mr-1"
                                onChange={e => setidUserSeleccionado(e.target.value)}
                            >
                                <option value="1">Selecciona un usuario</option>
                                {users.length > 0 && users.map(user => (
                                    <option value={user.id_usuario}>
                                        {user.nombre}  {user.apellido_paterno} {user.apellido_materno}
                                    </option>
                                ))}
                            </select>
                        )}

                    </td>
                    <td className="flex justify-center items-center gap-2 py-1">
                        <Tooltip placement="top" title="Zoom">
                            <button className="sero-tool-button sero-tool-action" onClick={() => functions.zoomToPolygon(poly.draw_id ? poly.draw_id : poly.id)}>
                                {getIcon('ZoomInMapIcon', { color: 'currentColor', fontSize: '26px' })}
                            </button>
                        </Tooltip>
                        <Tooltip placement="top" title="Descargar registros">
                            <button className="sero-tool-button sero-tool-action" onClick={() => functions.downloadPropertiesCsv(poly)}>
                                {getIcon('CloudDownloadIcon', { color: 'currentColor', fontSize: '26px' })}
                            </button>
                        </Tooltip>
                        <CSVLink
                            data={data}
                            filename={nameFile}
                            className="hidden"
                            ref={csvLinkRef}
                        />
                        <Tooltip placement="top" title="Mostrar tabla">
                            <button className="sero-tool-button sero-tool-action" onClick={() => functions.generateGrid(poly)}>
                                {getIcon('ViewKanbanIcon', { color: 'currentColor', fontSize: '26px' })}
                            </button>
                        </Tooltip>
                        {!poly.disabled_points ? (
                            <Tooltip placement="top" title="Sombrear">
                                <button className="sero-tool-button sero-tool-action" onClick={() => functions.disabledPointsSelected(poly)}>
                                    {getIcon('BrushIcon', { color: 'currentColor', fontSize: '26px' })}
                                </button>
                            </Tooltip>
                        ) : (
                            <Tooltip placement="top" title="Quitar sombreado">
                                <button className="sero-tool-button sero-tool-danger" onClick={() => functions.enablePointsBefore(poly)}>
                                    {getIcon('BrushIcon', { color: 'currentColor', fontSize: '26px' })}
                                </button>
                            </Tooltip>
                        )}

                        {!poly.distancia ? (
                            <Tooltip placement="top" title="Generar ruta">
                                <button className="sero-tool-button sero-tool-action" onClick={() => functions.getRoute(poly)}>
                                    {getIcon('AltRouteIcon', { color: 'currentColor', fontSize: '26px' })}
                                </button>
                            </Tooltip>
                        ) : (
                            <Tooltip placement="top" title="Quitar ruta">
                                <button className="sero-tool-button sero-tool-danger" onClick={() => functions.deleteRoute(poly)}>
                                    {getIcon('AltRouteIcon', { color: 'currentColor', fontSize: '26px' })}
                                </button>
                            </Tooltip>
                        )}
                        {!poly.user ? (
                            <Tooltip placement="top" title="Asignar usuario">
                                <button className="sero-tool-button sero-tool-action" onClick={() => functions.assigmentUser(poly)}>
                                    {getIcon('FaceIcon', { color: 'currentColor', fontSize: '26px' })}
                                </button>
                            </Tooltip>
                        ) : (
                            <Tooltip placement="top" title="Quitar usuario">
                                <button className="sero-tool-button sero-tool-danger" onClick={() => functions.deleteAssigmentUser(poly)}>
                                    {getIcon('FaceIcon', { color: 'currentColor', fontSize: '26px' })}
                                </button>
                            </Tooltip>
                        )}
                        <Tooltip placement="top" title="Información">
                            <button className="sero-tool-button sero-tool-action" onClick={() => functions.getInfoPolygon(poly)}>
                                {getIcon('InfoIcon', { color: 'currentColor', fontSize: '26px' })}
                            </button>
                        </Tooltip>

                    </td>
                </tr>
            ))}
        </table>
    )
}

export default TablePolygons