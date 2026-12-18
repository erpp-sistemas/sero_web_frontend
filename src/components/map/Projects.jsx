
import { getIcon } from '../../data/Icons';

const Projects = ({ data }) => {

    const { currentProjects, projectsLoaded, handleLoadPolygonsInMap, handleShareProject,
        handleDeletePolygonsInMap, handleEditPolygonsInMap, currentPage, totalPages, handlePageChange
    } = data;


    return (
        <div className="sero-tool-window w-full flex justify-center items-center flex-col">
            {currentProjects.map((project, index) => (
                <div key={index} className="sero-tool-project-card">
                    <p> <span className='font-medium'> Nombre: </span> {project.name} </p>
                    <p> <span className='font-medium'> Descripción: </span> {project.description} </p>
                    <p> <span className='font-medium'> Layer: </span> {project.layer.replaceAll('_', ' ')} </p>
                    <p> <span className='font-medium'> Fecha: </span> {project.created_at.split('T')[0]} - {project.created_at.split('T')[1].substring(0, 8)} </p>
                    {project.owner === 0 && (
                        <p className="font-medium text-yellow-700 inline-block rounded-md"> Compartido </p>
                    )}

                    <div className="sero-tool-actions">

                        {!projectsLoaded || !projectsLoaded.includes(project.project_id) ? (
                            <button className="sero-tool-button sero-tool-action"
                                onClick={() => handleLoadPolygonsInMap(project.project_id)}
                            >
                                {getIcon('LayersIcon', { color: 'currentColor', fontSize: '20px', marginRight: '5px' })}
                                Cargar
                            </button>
                        ) : null}

                        {project.owner === 1 && (
                            <button className="sero-tool-button sero-tool-action"
                                onClick={() => handleShareProject(project)}
                            >
                                {getIcon('ShareIcon', { color: 'currentColor', fontSize: '20px', marginRight: '5px' })}
                                Compartir
                            </button>
                        )}

                        {projectsLoaded && projectsLoaded.includes(project.project_id) && (
                            <>
                                <button className="sero-tool-button sero-tool-action"
                                    onClick={() => handleDeletePolygonsInMap(project)}
                                >
                                    {getIcon('DeleteIcon', { color: '#B42318', fontSize: '20px', marginRight: '5px' })}
                                    Quitar
                                </button>
                                {project.editable === 1 && (
                                    <button className="sero-tool-button sero-tool-action"
                                        onClick={() => handleEditPolygonsInMap(project)}
                                    >
                                        {getIcon('EditIcon', { color: 'currentColor', fontSize: '20px', marginRight: '5px' })}
                                        Editar
                                    </button>
                                )}
                            </>
                        )}

                    </div>
                </div>
            ))}
            {/* Controles de paginación */}
            <div className="flex gap-2 mt-2 text-gray-900">
                <button
                    className="sero-tool-button sero-tool-action"
                    onClick={() => handlePageChange(Math.max(currentPage - 1, 1))}
                    disabled={currentPage === 1}
                >
                    Anterior
                </button>
                <span className="px-2 py-1">{currentPage} / {totalPages}</span>
                <button
                    className="sero-tool-button sero-tool-action"
                    onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))}
                    disabled={currentPage === totalPages}
                >
                    Siguiente
                </button>
            </div>
        </div>
    )
}

export default Projects