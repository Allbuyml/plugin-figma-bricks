<?php
if (!defined('ABSPATH')) {
    exit;
}

// 1. Obtener plantillas existentes de Bricks
add_action('wp_ajax_ftb_get_templates', 'ftb_ajax_get_templates');

function ftb_ajax_get_templates() {
    if (!check_ajax_referer('ftb_ajax_nonce', 'nonce', false) || !current_user_can('manage_options')) {
        wp_send_json_error();
    }

    $templates = get_posts([
        'post_type' => 'bricks_template',
        'posts_per_page' => -1,
        'post_status' => 'publish'
    ]);

    $data = [];
    foreach ($templates as $t) {
        $data[] = [
            'id' => $t->ID,
            'title' => $t->post_title
        ];
    }

    wp_send_json_success($data);
}

// 2. Obtener Clases Globales de Bricks
add_action('wp_ajax_ftb_get_global_classes', 'ftb_ajax_get_global_classes');

function ftb_ajax_get_global_classes() {
    if (!check_ajax_referer('ftb_ajax_nonce', 'nonce', false) || !current_user_can('manage_options')) {
        wp_send_json_error();
    }

    // Bricks guarda las clases globales en wp_options 'bricks_global_classes'
    $classes = get_option('bricks_global_classes', []);
    wp_send_json_success($classes);
}

// 3. Guardar / Sobrescribir Plantilla
add_action('wp_ajax_ftb_save_template', 'ftb_ajax_save_template');

function ftb_ajax_save_template() {
    if (!check_ajax_referer('ftb_ajax_nonce', 'nonce', false) || !current_user_can('manage_options')) {
        wp_send_json_error(['message' => 'Sin permisos']);
    }

    $mode = sanitize_text_field($_POST['mode'] ?? 'new');
    $content = json_decode(stripslashes($_POST['content'] ?? '[]'), true);
    
    if (empty($content)) {
        wp_send_json_error(['message' => 'Contenido vacío']);
    }

    $post_id = 0;

    if ($mode === 'new') {
        $title = sanitize_text_field($_POST['template_name'] ?? 'Figma Import');
        $post_id = wp_insert_post([
            'post_title' => $title,
            'post_type' => 'bricks_template',
            'post_status' => 'publish'
        ]);
        
        // Asignar el tipo de plantilla (sección por defecto)
        update_post_meta($post_id, '_bricks_template_type', 'section');
        
    } else {
        $post_id = intval($_POST['template_id'] ?? 0);
        if (!$post_id) {
            wp_send_json_error(['message' => 'ID de plantilla inválido']);
        }
    }

    if (!is_wp_error($post_id) && $post_id > 0) {
        // Bricks Builder guarda la data estructurada en el meta '_bricks_page_content_2'
        // Extraer 'content' si viene envuelto en el formato de exportación
        $elements = isset($content['content']) ? $content['content'] : $content;
        update_post_meta($post_id, '_bricks_page_content_2', $elements);
        FTB_Logger::log('success', "Plantilla guardada/actualizada con éxito (Post ID: $post_id)");
        wp_send_json_success(['message' => 'Plantilla guardada con éxito', 'post_id' => $post_id]);
    } else {
        FTB_Logger::log('error', "Error al guardar el post en WordPress (Modo: $mode)");
        wp_send_json_error(['message' => 'Error al guardar el post en WordPress']);
    }
}
