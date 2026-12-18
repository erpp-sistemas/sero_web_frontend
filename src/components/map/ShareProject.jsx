import PropTypes from 'prop-types';
import { useEffect, useState } from 'react'
import { getSpaceUsers } from '../../api/map';
import { useSelector } from 'react-redux';
import { getIcon } from '../../data/Icons';
import { sendDataProjectShare } from '../../services/map.service';
import Spinner from './Spinner';
import Message from './Message';

const ShareProject = ({ data }) => {

    const { setActiveShare, project } = data;
    const placeId = useSelector(state => state.plaza_mapa.place_id);

    const [users, setUsers] = useState([]);
    const [selectedUser, setSelectedUser] = useState(null);
    const [editPermission, setEditPermission] = useState(false);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        getUsers();
    }, [])

    const getUsers = async () => {
        try { const response = await getSpaceUsers(placeId); setUsers(response.data); }
        catch { alert('No se pudieron cargar los usuarios de esta plaza'); }
    }

    const handleShareProject = async () => {
        if (loading) return;
        if (!selectedUser) return alert('Selecciona un usuario para compartir el proyecto');
        setLoading(true);
        try {
            await sendDataProjectShare({project_id:project.project_id,shared_with:Number(selectedUser),edit_permission:editPermission});
            setMessage({title:'Mensaje',text:'Proyecto compartido correctamente',type:'success'});
        } catch (error) { alert(error.response?.data?.message || 'No se pudo compartir el proyecto'); }
        finally { setLoading(false); }
    };

    return (
        <div className="sero-tool-window w-full mx-auto flex justify-center items-center flex-col mb-4 font-sans text-gray-900">

            {message && <Message title={message.title} text={message.text} type={message.type} />}

            <div className="sero-tool-group mb-4">
                <h2 className="text-xl font-medium mb-2">Comparte tu proyecto</h2>
                <p className="text-sm mb-4 text-gray-400">Puedes compartir tu proyecto con otros usuarios para que puedan verlo y colaborar contigo.</p>


                {!loading && (
                    <>
                        {/* SELECT CON LA LISTA DE USUARIOS */}
                        <select className="w-full p-2 border border-gray-300 rounded-md mb-4"
                            onChange={(e) => setSelectedUser(e.target.value)}
                        >
                            <option value="">Selecciona un usuario</option>
                            {users.length > 0 ? (
                                users.map((user) => (
                                    <option key={user.id_usuario} value={user.id_usuario}>
                                        {user.nombre} {user.apellido_paterno}
                                    </option>
                                ))
                            ) : (
                                <option value="">No hay usuarios disponibles</option>
                            )}
                        </select>

                        {/* CHECK PARA ACTIVAR O DESACTIVAR EL PERMISO DE EDICION */}
                        <div className="flex items-center mb-4">
                            <input type="checkbox" id="editPermission" className="mr-2 w-6"
                                checked={editPermission}
                                onChange={(e) => setEditPermission(e.target.checked)}
                            />
                            <label htmlFor="editPermission" className="text-sm">Permitir edición del proyecto</label>
                        </div>

                        <div className='flex flex-col gap-2 items-center justify-center'>
                            <button className="sero-tool-button sero-tool-primary"
                                onClick={handleShareProject}
                            >
                                {getIcon('ShareIcon', { color: 'currentColor', fontSize: '20px', marginRight: '5px' })}
                                Compartir proyecto
                            </button>

                            <button className="sero-tool-button sero-tool-secondary"
                                onClick={() => setActiveShare(false)}
                            >
                                {getIcon('CloseIcon', { color: 'currentColor', fontSize: '20px', marginRight: '5px' })}
                                Cancelar
                            </button>
                        </div>
                    </>
                )}

                {loading && (
                    <div className="mt-4 text-gray-500">
                        Compartiendo proyecto...
                        <Spinner />
                    </div>
                )}


            </div>


        </div>
    )
}

export default ShareProject
ShareProject.propTypes = {data: PropTypes.object.isRequired};
