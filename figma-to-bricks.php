<?php
/**
 * Plugin Name: Figma to Bricks
 * Description: Convierte diseños de Figma en plantillas de Bricks Builder. Soporta frames específicos, placeholders y todos los tipos de nodos de Figma.
 * Version: 2.0.0
 * Author: Antigravity
 */

if (!defined('ABSPATH')) {
    exit;
}

define('FTB_PLUGIN_DIR', plugin_dir_path(__FILE__));
define('FTB_PLUGIN_URL', plugin_dir_url(__FILE__));
define('FTB_VERSION', '2.0.0');

// Cargar los archivos del plugin
require_once FTB_PLUGIN_DIR . 'includes/logger.php';
require_once FTB_PLUGIN_DIR . 'includes/settings.php';
require_once FTB_PLUGIN_DIR . 'includes/api-proxy.php';
require_once FTB_PLUGIN_DIR . 'includes/bricks-integration.php';

// ─────────────────────────────────────────────────────────────
// ACTIVACIÓN DEL PLUGIN: subir placeholder UNA sola vez
// ─────────────────────────────────────────────────────────────
register_activation_hook(__FILE__, 'ftb_on_activation');

function ftb_on_activation() {
    ftb_ensure_placeholder_uploaded();
}

/**
 * Sube el placeholder de imágenes a la Biblioteca de Medios de WP si aún no existe.
 * Guarda el URL en una opción para no volver a subirlo.
 */
function ftb_ensure_placeholder_uploaded() {
    // Si ya existe un placeholder guardado, no hacer nada
    if (get_option('ftb_placeholder_url')) {
        return get_option('ftb_placeholder_url');
    }

    $placeholder_source = FTB_PLUGIN_DIR . 'assets/img/placeholder.jpg';

    if (!file_exists($placeholder_source)) {
        return ''; // La imagen fuente no existe
    }

    // Necesitamos las funciones de subida de WP
    require_once ABSPATH . 'wp-admin/includes/image.php';
    require_once ABSPATH . 'wp-admin/includes/file.php';
    require_once ABSPATH . 'wp-admin/includes/media.php';

    $upload_dir = wp_upload_dir();
    $dest_path  = $upload_dir['path'] . '/ftb-placeholder.jpg';
    $dest_url   = $upload_dir['url'] . '/ftb-placeholder.jpg';

    // Copiar el archivo al directorio de uploads
    if (!copy($placeholder_source, $dest_path)) {
        return '';
    }

    // Crear el attachment en la Biblioteca de Medios
    $attachment_id = wp_insert_attachment([
        'guid'           => $dest_url,
        'post_mime_type' => 'image/jpeg',
        'post_title'     => 'FTB Placeholder',
        'post_content'   => '',
        'post_status'    => 'inherit',
    ], $dest_path);

    if (is_wp_error($attachment_id)) {
        return '';
    }

    // Generar los metadatos (thumbnails, etc.)
    $attach_data = wp_generate_attachment_metadata($attachment_id, $dest_path);
    wp_update_attachment_metadata($attachment_id, $attach_data);

    // Guardar la URL y el ID para reutilización
    update_option('ftb_placeholder_url', $dest_url);
    update_option('ftb_placeholder_id', $attachment_id);

    return $dest_url;
}

// ─────────────────────────────────────────────────────────────
// CARGAR SCRIPTS EN EL ADMIN
// ─────────────────────────────────────────────────────────────
add_action('admin_enqueue_scripts', 'ftb_enqueue_admin_scripts');

function ftb_enqueue_admin_scripts($hook) {
    if (strpos($hook, 'ftb') === false) {
        return;
    }

    // Estilos
    wp_enqueue_style('ftb-admin-style', FTB_PLUGIN_URL . 'assets/css/admin-style.css', [], FTB_VERSION);

    // Scripts (en el footer para que el DOM esté listo)
    wp_enqueue_script('ftb-transformer', FTB_PLUGIN_URL . 'assets/js/transformer.js', [], FTB_VERSION, true);
    wp_enqueue_script('ftb-bricks-exporter', FTB_PLUGIN_URL . 'assets/js/bricks-exporter.js', ['ftb-transformer'], FTB_VERSION, true);
    wp_enqueue_script('ftb-admin-ui', FTB_PLUGIN_URL . 'assets/js/admin-ui.js', ['jquery', 'ftb-bricks-exporter'], FTB_VERSION, true);

    // Obtener la URL del placeholder (la genera/obtiene de la opción guardada)
    $placeholder_url = get_option('ftb_placeholder_url', FTB_PLUGIN_URL . 'assets/img/placeholder.jpg');

    // Pasar variables a JavaScript
    wp_localize_script('ftb-admin-ui', 'ftbData', [
        'ajax_url'        => admin_url('admin-ajax.php'),
        'nonce'           => wp_create_nonce('ftb_ajax_nonce'),
        'placeholder_url' => esc_url($placeholder_url),
        'plugin_url'      => FTB_PLUGIN_URL,
        'version'         => FTB_VERSION,
    ]);
}
