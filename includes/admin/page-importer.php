<?php
if (!defined('ABSPATH')) exit;

$token = get_option('ftb_figma_token');
?>
<div class="wrap ftb-wrap">
    <h1>Importador Figma to Bricks</h1>
    
    <?php if (empty($token)) : ?>
        <div class="notice notice-warning inline"><p>Por favor, configura tu Token de Figma en la pestaña de <strong>Ajustes</strong> antes de importar.</p></div>
    <?php else : ?>
        <div class="ftb-importer-card">
            <h2>Generar Plantilla</h2>
            <div class="ftb-form-group">
                <label>Figma File URL o Key</label>
                <input type="text" id="ftb_file_key" placeholder="ej. https://www.figma.com/design/abc123DEF456/Mi-Proyecto" class="regular-text" />
            </div>

            <div class="ftb-form-group">
                <label>Destino en Bricks</label>
                <select id="ftb_import_mode">
                    <option value="new">Crear Nueva Plantilla</option>
                    <option value="overwrite">Sobrescribir Plantilla Existente</option>
                </select>
            </div>

            <div class="ftb-form-group" id="ftb_new_template_wrap">
                <label>Nombre de la Nueva Plantilla</label>
                <input type="text" id="ftb_template_name" placeholder="Mi Diseño Figma" class="regular-text" />
            </div>

            <div class="ftb-form-group" id="ftb_existing_template_wrap" style="display:none;">
                <label>Selecciona la plantilla a sobrescribir</label>
                <select id="ftb_existing_template_id">
                    <option value="">Cargando plantillas...</option>
                </select>
            </div>

            <button type="button" id="ftb_import_btn" class="button button-primary button-hero">
                Importar desde Figma
            </button>

            <div id="ftb_status_message" class="ftb-status"></div>
        </div>
    <?php endif; ?>
</div>
