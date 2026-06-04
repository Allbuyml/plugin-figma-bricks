<?php
if (!defined('ABSPATH')) {
    exit;
}

// Agregar menús en el panel de administración
add_action('admin_menu', 'ftb_add_admin_menu');

function ftb_add_admin_menu() {
    // Menú Principal
    add_menu_page(
        'Figma to Bricks',
        'Figma to Bricks',
        'manage_options',
        'ftb-importer',
        'ftb_page_importer_html',
        'dashicons-layout',
        30
    );

    // Submenús
    add_submenu_page(
        'ftb-importer',
        'Importador',
        'Importador',
        'manage_options',
        'ftb-importer',
        'ftb_page_importer_html'
    );

    add_submenu_page(
        'ftb-importer',
        'Ajustes',
        'Ajustes',
        'manage_options',
        'ftb-settings',
        'ftb_page_settings_html'
    );

    add_submenu_page(
        'ftb-importer',
        'Guía de Uso',
        'Guía de Uso',
        'manage_options',
        'ftb-guide',
        'ftb_page_guide_html'
    );

    add_submenu_page(
        'ftb-importer',
        'Logs',
        'Logs',
        'manage_options',
        'ftb-logs',
        'ftb_page_logs_html'
    );
}

// Registrar ajustes
add_action('admin_init', 'ftb_register_settings');

function ftb_register_settings() {
    register_setting('ftb_settings_group', 'ftb_figma_token');
}

// Enqueue styles for all FTB pages
add_action('admin_enqueue_scripts', 'ftb_admin_styles_all_pages');
function ftb_admin_styles_all_pages($hook) {
    if (strpos($hook, 'ftb') !== false) {
        wp_enqueue_style('ftb-admin-style', FTB_PLUGIN_URL . 'assets/css/admin-style.css', [], '1.0.1');
    }
}

// Cargar las vistas
function ftb_page_importer_html() {
    require_once FTB_PLUGIN_DIR . 'includes/admin/page-importer.php';
}

function ftb_page_settings_html() {
    require_once FTB_PLUGIN_DIR . 'includes/admin/page-settings.php';
}

function ftb_page_guide_html() {
    require_once FTB_PLUGIN_DIR . 'includes/admin/page-guide.php';
}

function ftb_page_logs_html() {
    require_once FTB_PLUGIN_DIR . 'includes/admin/page-logs.php';
}
