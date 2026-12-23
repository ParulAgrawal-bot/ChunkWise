import React from 'react';
import PropTypes from 'prop-types';

const DropFileInput = ({ onFileChange, disabled }) => (
    <input
        id="pdf-attachment"
        aria-label="Attach PDF"
        type="file"
        accept=".pdf,application/pdf"
        disabled={disabled}
        onChange={e => {
            const file = e.target.files[0];
            if (file) onFileChange([file]);
            e.target.value = '';
        }}
    />
);

DropFileInput.propTypes = {
    onFileChange: PropTypes.func.isRequired,
    disabled: PropTypes.bool
};

export default DropFileInput;
