
const typeStyles = {
    success: 'sero-tool-message-success',
    error: 'sero-tool-message-error',
    info: 'sero-tool-message-info',
    warning: 'sero-tool-message-warning',
    default: 'sero-tool-message-info'
};

const Message = ({ title, text, type = 'default' }) => {

    return (
        <div
            className={`sero-tool-message ${typeStyles[type] || typeStyles.default}`}
            style={{ minWidth: 'min(200px, calc(100vw - 32px))', maxWidth: 'min(350px, calc(100vw - 32px))' }}
        >
            <p className='text-lg font-semibold upper'> {title} </p>
            <p className='text-sm'>{text}</p>
        </div>
    );
};

export default Message