<?php
if (!defined('ABSPATH')) exit;

// Manejar limpieza de logs si se envió por POST (opcional, lo haremos sencillo por ahora)
if (isset($_POST['ftb_clear_logs']) && check_admin_referer('ftb_clear_logs_action')) {
    FTB_Logger::clear_logs();
    echo '<div class="notice notice-success"><p>Logs borrados correctamente.</p></div>';
}

$logs = FTB_Logger::get_logs();
?>
<div class="wrap ftb-wrap">
    <h1>Registro de Actividad (Logs)</h1>
    
    <div class="ftb-settings-card">
        <form method="post" style="margin-bottom: 20px; text-align: right;">
            <?php wp_nonce_field('ftb_clear_logs_action'); ?>
            <input type="hidden" name="ftb_clear_logs" value="1" />
            <button type="submit" class="button button-secondary">Limpiar Logs</button>
        </form>

        <table class="wp-list-table widefat fixed striped">
            <thead>
                <tr>
                    <th style="width: 150px;">Fecha y Hora</th>
                    <th style="width: 100px;">Tipo</th>
                    <th>Mensaje</th>
                </tr>
            </thead>
            <tbody>
                <?php if (empty($logs)) : ?>
                    <tr>
                        <td colspan="3">No hay registros de actividad.</td>
                    </tr>
                <?php else : ?>
                    <?php foreach ($logs as $log) : 
                        $color = $log['type'] === 'error' ? 'red' : ($log['type'] === 'success' ? 'green' : 'black');
                    ?>
                        <tr>
                            <td><?php echo esc_html($log['time']); ?></td>
                            <td style="color: <?php echo $color; ?>; font-weight: bold; text-transform: uppercase;">
                                <?php echo esc_html($log['type']); ?>
                            </td>
                            <td><?php echo esc_html($log['message']); ?></td>
                        </tr>
                    <?php endforeach; ?>
                <?php endif; ?>
            </tbody>
        </table>
    </div>
</div>
