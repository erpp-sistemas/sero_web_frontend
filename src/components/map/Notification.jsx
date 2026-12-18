import PropTypes from 'prop-types';
import { useState, useEffect } from 'react';

// API
import { getSpaceUsers } from '../../api/map';

// COMPONENTS
import { getIcon } from '../../data/Icons';
import { sendNotificationService, uploadImageNotificationService } from '../../services/push-notification.service';

// LIBRERIES
import { useSelector } from 'react-redux';



const Notification = ({ data }) => {

    const placeId = useSelector(state => state.plaza_mapa.place_id);

    const { setShowTools, setShowModal } = data;

    const [gestores, setGestores] = useState([]);
    const [typeMessage, setTypeMessage] = useState("1")
    const [gestoresSeleccionados, setGestoresSeleccionados] = useState([]);
    const [headings, setHeadings] = useState('');
    const [contents, setContents] = useState('');
    const [category, setCategory] = useState('');
    const [image, setImage] = useState('');
    const [file, setFile] = useState(null);
    const [isLoading, setIsLoading] = useState(false);


    useEffect(() => {
        getInitGestores().catch(() => alert('No se pudieron cargar los destinatarios de la plaza'));
    }, [])

    useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);

    const getInitGestores = async () => {
        const { data } = await getSpaceUsers(placeId);
        const users = filterUsers(data);
        setGestores(users);
    }

    const filterUsers = (users) => {
        const users_filter = users.filter(user => {
            return user.can_notify
        })
        return users_filter;
    }

    const handleChangeGestor = (e) => {
        const values = Array.from(e.target.selectedOptions, option => option.value);
        const gestoresFiltrados = gestores.filter(gestor => values.includes(gestor.id_usuario.toString()));
        setGestoresSeleccionados(gestoresFiltrados);
    }

    const handlePhoto = (e) => {
        const selected = e.target.files?.[0];
        if (!selected) return;
        if (!['image/jpeg','image/png','image/webp'].includes(selected.type) || selected.size > 5*1024*1024) return alert('Selecciona una imagen JPG, PNG o WebP de hasta 5 MB');
        if (image) URL.revokeObjectURL(image);
        const preview = URL.createObjectURL(selected);
        setImage(preview);
        setFile(e.target.files[0]);
    }

    const handleSendNotification = async () => {
        if (isLoading) return;
        if (![headings.trim(),contents.trim(),category].every(Boolean)) return alert('Título, categoría y contenido son obligatorios');
        if (typeMessage === '2' && !gestoresSeleccionados.length) return alert('Selecciona al menos un destinatario');
        setIsLoading(true);
        try {
            let image_url = '';
            if (file) {
                const formData = new FormData(); formData.append('image',file);
                image_url = (await uploadImageNotificationService(formData,placeId)).url_image;
            }
            const result = await sendNotificationService({place_id:placeId,category,contents,headings,type:typeMessage,
                image_url,users:typeMessage === '1' ? [] : gestoresSeleccionados.map(user => user.id_usuario)});
            alert(result.data.message);
            cleanData(); handleCancel();
        } catch (error) { alert(error.response?.data?.message || 'No se pudo confirmar el envío. Verifica el resultado antes de reintentar.'); }
        finally { setIsLoading(false); }
    };

    const cleanData = () => {
        setTypeMessage("1")
        setGestoresSeleccionados([])
        setHeadings('');
        setContents('');
        setCategory('');
        if (image) URL.revokeObjectURL(image);
        setImage('');
        setFile(null);
    }

    const handleCancel = () => {
        setShowModal(true);
        setShowTools(false);
    }



    return (
        <div className="sero-tool-window font-sans">
            <div className="w-full mx-auto flex justify-center items-center flex-col mb-4">
                <div className='sero-tool-group mb-4'>
                    <div className='flex justify-center items-center gap-2 mb-2'>
                        {(getIcon('BlurLinearIcon', { color: 'currentColor', fontSize: '26px' }))}
                        <p className="text-gray-900 text-base text-center font-medium">Tipo de mensaje</p>
                    </div>

                    <select className="w-full py-1 rounded-md text-gray-900 px-2 mb-2" onChange={(e) => setTypeMessage(e.target.value)}>
                        <option value="1">Masivo</option>
                        <option value="2">Por usuario(s)</option>
                    </select>

                    {typeMessage === "2" && (
                        <>
                            <p className="text-gray-900 text-base text-center font-medium">Seleccione uno o varios usuarios:</p>
                            <p className="px-4 text-xs text-center text-gray-500 mb-2">Para seleccionar varios usuarios mantenga la tecla control presionada y seleccione a los usuarios</p>
                            <select multiple className='w-full rounded-md py-2 text-gray-900 px-4' onChange={handleChangeGestor}>

                                {gestores.length > 0 && gestores.map(gestor => (
                                    <option className="mb-1 border-b-2" key={gestor.id_usuario} value={gestor.id_usuario}>
                                        {gestor.nombre} {gestor.apellido_paterno} {gestor.apellido_materno}
                                    </option>
                                ))}
                            </select>
                        </>
                    )}
                </div>

                <div className='sero-tool-group'>
                    <div className='flex justify-center items-center gap-2 mb-2'>
                        {getIcon('ArticleIcon', { color: 'currentColor', fontSize: '26px' })}
                        <h1 className='text-center text-gray-900 font-medium text-base'>Datos del mensaje</h1>
                    </div>
                    <div className="text-gray-900">
                        <input className="p-1 px-2 rounded-md mb-2 w-full mt-2" type="text" placeholder='titulo del mensaje' onChange={(e) => setHeadings(e.target.value)} />
                        <select className="w-full py-1 px-2 rounded-md mt-2" onChange={(e) => setCategory(e.target.value)}>
                            <option value="0">--- Seleccione la categoria ---</option>
                            <option value={1}>Social</option>
                            <option value={2}>Aviso</option>
                            <option value={3}>Seguimiento</option>
                        </select>

                        <textarea onChange={(e) => setContents(e.target.value)} placeholder='contenido del mensaje' className="mt-2 w-full px-2" rows={5} name="" id=""></textarea>
                        <input className="mt-2 w-full" type="file" onChange={handlePhoto} />
                        {image !== '' && (
                            <div className='foto-preview'>
                                <img src={image} alt="" />
                            </div>

                        )}
                        <div className="sero-tool-actions">
                            <button className="sero-tool-button sero-tool-secondary"
                                onClick={handleCancel}
                            >
                                {getIcon('CloseIcon', {})}
                                Cancelar
                            </button>
                            <button className="sero-tool-button sero-tool-primary"
                                disabled={isLoading} onClick={handleSendNotification}
                            >
                                {getIcon('CheckCircleIcon', {})}
                                Enviar
                            </button>
                        </div>
                        {isLoading && <h3 className='text-center mt-2 py-1 bg-gray-300 rounded-md'> Enviando mensaje... </h3>}
                    </div>
                </div>

            </div>
        </div>
    )
}

export default Notification
Notification.propTypes = {data: PropTypes.object.isRequired};
