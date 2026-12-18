import { useState, useEffect } from 'react'
import { Modal } from '@mui/material';

import { getIcon } from '../../data/Icons';




const ModalFieldChart = ({ setShowModal, fields, responseField }) => {


    //console.log(fields)
    const [open, setOpen] = useState(true);
    const [showFieldPlus, setShowFieldPlus] = useState(false);
    const [field, setField] = useState(fields[0]);
    const [option, setOption] = useState('1');
    const [fieldPlus, setFieldPlus] = useState('')


    const handleClose = () => {
        setOpen(false);
        setShowModal(false)
    };


    const handleOption = e => {
        const res = e.target.value;
        setOption(res)
        if (res === '2') {
            setShowFieldPlus(true)
        } else {
            setShowFieldPlus(false);
        }
    }

    const handleRes = (type) => {

        if(option === '2' && fieldPlus === '') {
            return alert("El campo de suma es obligatorio")
        }

        responseField(type, field, option, fieldPlus);
    }


    return (
        <div className="sero-tool-window ">
            <Modal className="sero-tool-modal"
                open={open}
                onClose={handleClose}
                aria-labelledby="parent-modal-title"
                aria-describedby="parent-modal-description"
            >
                <div className="sero-tool-modal-panel">
                    <h1 className='text-sm uppercase text-gray-900 font-medium mb-4'>Ingresa los datos para generar la gráfica</h1>
                    <label htmlFor="field" className="text-blue-900"> Selecciona el campo base </label>
                    <select className='py-1 w-full rounded-md text-gray-900 mb-3' name="field" id="field" onChange={e => setField(e.target.value)}>
                        <option value="---">---</option>
                        {fields.map(field => (
                            <option key={field} value={field}> {field.replace('_', ' ')} </option>
                        ))}
                    </select>
                    <label htmlFor="option" className="text-blue-900"> Selecciona el tipo </label>
                    <select className='py-1 w-full rounded-md text-gray-900' name="option" id="option" onChange={handleOption}>
                        <option value="---">---</option>
                        <option value="1">Conteo</option>
                        <option value="2">Suma</option>
                    </select>
                    {showFieldPlus && (
                        <div className='mt-3'>
                            <label htmlFor="field-plus" className="text-blue-900"> Selecciona el campo para sumar </label>
                            <select className='py-1 w-full rounded-md text-gray-900 mb-3' name="field-plus" id="field-plus" onChange={e => setFieldPlus(e.target.value)}>
                                <option value="---">---</option>
                                {fields.map(field => (
                                    <option key={field} value={field}> {field.replace('_', ' ')} </option>
                                ))}
                            </select>
                        </div>
                    )}
                    <button className="sero-tool-button sero-tool-secondary" onClick={() => handleRes(false)}>
                        Cancelar
                    </button>
                    <button className="sero-tool-button sero-tool-primary" onClick={() => handleRes(true)}>
                        Aceptar
                    </button>
                </div>

            </Modal>
        </div>
    )
}

export default ModalFieldChart