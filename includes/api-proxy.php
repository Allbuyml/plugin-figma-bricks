<?php
if (!defined('ABSPATH')) {
    exit;
}

add_action('wp_ajax_ftb_fetch_figma', 'ftb_ajax_fetch_figma');

function ftb_ajax_fetch_figma() {
    if (!check_ajax_referer('ftb_ajax_nonce', 'nonce', false) || !current_user_can('manage_options')) {
        FTB_Logger::log('error', 'Intento de acceso sin permisos a fetch_figma.');
        wp_send_json_error(['message' => 'No tienes permisos para realizar esta acción.']);
    }

    $file_key_raw = sanitize_text_field($_POST['file_key'] ?? '');

    if (empty($file_key_raw)) {
        wp_send_json_error(['message' => 'El File Key de Figma es requerido.']);
    }

    $file_key = $file_key_raw;
    $node_id  = null;

    // Extraer ID y node-id si mandaron URL (soporta /file/ y /design/)
    if (strpos($file_key_raw, 'figma.com') !== false) {
        preg_match('/(?:file|design)\/([a-zA-Z0-9]+)/', $file_key_raw, $matches);
        if (isset($matches[1])) {
            $file_key = $matches[1];
        } else {
            FTB_Logger::log('error', "No se pudo extraer el ID de la URL: $file_key_raw");
            wp_send_json_error(['message' => 'No se pudo extraer el ID del documento de la URL.']);
        }

        // Extraer node-id si existe (ej. ?node-id=5-2)
        if (preg_match('/[?&]node-id=([^&]+)/', $file_key_raw, $nodeMatches)) {
            $node_id = urldecode($nodeMatches[1]);
        }
    }

    $token = get_option('ftb_figma_token');

    if (empty($token)) {
        FTB_Logger::log('error', 'Intento de importación sin configurar el token.');
        wp_send_json_error(['message' => 'Token de Figma no configurado. Ve a los ajustes del plugin.']);
    }

    // Si hay un node-id, usar el endpoint de nodos específicos
    if ($node_id) {
        $api_url = "https://api.figma.com/v1/files/{$file_key}/nodes?ids=" . urlencode($node_id);
        FTB_Logger::log('info', "Consultando nodo específico: $node_id del archivo $file_key");
    } else {
        $api_url = "https://api.figma.com/v1/files/{$file_key}";
        FTB_Logger::log('info', "Consultando archivo completo: $file_key");
    }

    $response = wp_remote_get($api_url, [
        'headers' => [
            'X-Figma-Token' => $token
        ],
        'timeout' => 30
    ]);

    if (is_wp_error($response)) {
        $err = $response->get_error_message();
        FTB_Logger::log('error', "Error de conexión HTTP: $err");
        wp_send_json_error(['message' => 'Error de conexión: ' . $err]);
    }

    $status = wp_remote_retrieve_response_code($response);
    $body   = wp_remote_retrieve_body($response);

    if ($status !== 200) {
        $error_data = json_decode($body, true);
        $err_msg    = $error_data['err'] ?? 'Desconocido';
        FTB_Logger::log('error', "Error de API Figma ($status) para ID $file_key: $err_msg");
        wp_send_json_error(['message' => 'Error de Figma: ' . $err_msg]);
    }

    $data = json_decode($body, true);

    // Normalizar el formato: si es nodo específico, reconstruir en formato de archivo
    if ($node_id && isset($data['nodes'])) {
        $node_key     = array_key_first($data['nodes']);
        $node_document = $data['nodes'][$node_key]['document'] ?? null;

        if (!$node_document) {
            wp_send_json_error(['message' => 'No se encontró el nodo especificado en el documento.']);
        }

        // Convertirlo en una estructura similar al archivo completo para que el JS no distinga
        $data = [
            'name'     => $node_document['name'] ?? 'Figma Frame',
            'document' => [
                'children' => [
                    [
                        'name'     => $node_document['name'] ?? 'Page',
                        'children' => [$node_document]
                    ]
                ]
            ]
        ];

        FTB_Logger::log('success', "Nodo específico extraído y normalizado: {$node_document['name']}");
    } else {
        FTB_Logger::log('success', "Datos descargados exitosamente de Figma (ID: $file_key)");
    }

    wp_send_json_success($data);
}
