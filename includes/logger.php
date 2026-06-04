<?php
if (!defined('ABSPATH')) {
    exit;
}

class FTB_Logger {
    const OPTION_NAME = 'ftb_logs_data';
    const MAX_LOGS = 100;

    /**
     * Agrega un nuevo log
     * @param string $type 'error', 'success', 'info'
     * @param string $message
     */
    public static function log($type, $message) {
        $logs = get_option(self::OPTION_NAME, []);
        if (!is_array($logs)) {
            $logs = [];
        }

        $new_log = [
            'time' => current_time('mysql'),
            'type' => sanitize_text_field($type),
            'message' => sanitize_text_field($message)
        ];

        array_unshift($logs, $new_log); // Insertar al principio

        // Mantener solo el máximo permitido
        if (count($logs) > self::MAX_LOGS) {
            $logs = array_slice($logs, 0, self::MAX_LOGS);
        }

        update_option(self::OPTION_NAME, $logs);
    }

    /**
     * Obtiene los logs
     */
    public static function get_logs() {
        return get_option(self::OPTION_NAME, []);
    }

    /**
     * Borra los logs
     */
    public static function clear_logs() {
        delete_option(self::OPTION_NAME);
    }
}
