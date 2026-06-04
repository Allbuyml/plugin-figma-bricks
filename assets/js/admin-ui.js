jQuery(document).ready(function($) {
    
    // UI Toggles
    $('#ftb_import_mode').on('change', function() {
        if ($(this).val() === 'new') {
            $('#ftb_new_template_wrap').show();
            $('#ftb_existing_template_wrap').hide();
        } else {
            $('#ftb_new_template_wrap').hide();
            $('#ftb_existing_template_wrap').show();
            loadBricksTemplates();
        }
    });

    // Cargar plantillas existentes si se eligió sobrescribir
    function loadBricksTemplates() {
        const select = $('#ftb_existing_template_id');
        if (select.find('option').length > 1) return; // Ya cargadas

        $.post(ftbData.ajax_url, {
            action: 'ftb_get_templates',
            nonce: ftbData.nonce
        }, function(response) {
            if (response.success) {
                select.empty();
                response.data.forEach(t => {
                    select.append(`<option value="${t.id}">${t.title}</option>`);
                });
            } else {
                select.html('<option value="">Error al cargar plantillas</option>');
            }
        });
    }

    // Botón Importar
    $('#ftb_import_btn').on('click', async function() {
        const fileKey = $('#ftb_file_key').val().trim();
        const mode = $('#ftb_import_mode').val();
        const templateName = $('#ftb_template_name').val().trim();
        const templateId = $('#ftb_existing_template_id').val();

        if (!fileKey) {
            alert('Por favor ingresa un ID o URL de Figma.');
            return;
        }

        if (mode === 'new' && !templateName) {
            alert('Por favor ingresa un nombre para la nueva plantilla.');
            return;
        }

        if (mode === 'overwrite' && !templateId) {
            alert('Por favor selecciona una plantilla para sobrescribir.');
            return;
        }

        const statusDiv = $('#ftb_status_message');
        statusDiv.html('<p>1/4 Obteniendo datos de Figma...</p>');
        $(this).prop('disabled', true);

        try {
            // 1. Fetch Figma
            const figmaRes = await $.post(ftbData.ajax_url, {
                action: 'ftb_fetch_figma',
                nonce: ftbData.nonce,
                file_key: fileKey
            });

            if (!figmaRes.success) throw new Error(figmaRes.data.message);
            const figmaData = figmaRes.data;

            statusDiv.html('<p>2/4 Obteniendo Clases Globales de Bricks...</p>');

            // 2. Fetch Global Classes
            const classesRes = await $.post(ftbData.ajax_url, {
                action: 'ftb_get_global_classes',
                nonce: ftbData.nonce
            });

            const globalClasses = classesRes.success ? classesRes.data : [];

            statusDiv.html('<p>3/4 Transformando diseño y mapeando clases...</p>');

            // 3. Transform and Export
            const cleanData = window.ftbTransformFigmaFile(figmaData);
            const bricksElements = window.ftbExportToBricks(cleanData, globalClasses);

            statusDiv.html('<p>4/4 Guardando en Bricks Builder...</p>');

            // 4. Save to Bricks
            const saveRes = await $.post(ftbData.ajax_url, {
                action: 'ftb_save_template',
                nonce: ftbData.nonce,
                mode: mode,
                template_name: templateName,
                template_id: templateId,
                content: JSON.stringify(bricksElements)
            });

            if (!saveRes.success) throw new Error(saveRes.data.message);

            statusDiv.html(`<p style="color: green; font-weight: bold;">¡Éxito! ${saveRes.data.message}. Puedes ver la plantilla con ID: ${saveRes.data.post_id}</p>`);
            
        } catch (error) {
            statusDiv.html(`<p style="color: red;">Error: ${error.message}</p>`);
        } finally {
            $('#ftb_import_btn').prop('disabled', false);
        }
    });

});
