<?php
if (!defined('ABSPATH')) exit;
$token = get_option('ftb_figma_token');
?>
<div class="wrap ftb-wrap">
    <h1>Ajustes: Figma to Bricks</h1>
    
    <div class="ftb-settings-card">
        <h2>Credenciales de la API</h2>
        <form method="post" action="options.php">
            <?php settings_fields('ftb_settings_group'); ?>
            <table class="form-table">
                <tr valign="top">
                    <th scope="row">Figma Personal Access Token</th>
                    <td>
                        <input type="password" name="ftb_figma_token" value="<?php echo esc_attr($token); ?>" class="regular-text" />
                        <p class="description">Este token permite al plugin descargar tus diseños. Para generarlo, ve a Figma > Settings > Personal access tokens.</p>
                    </td>
                </tr>
            </table>
            <?php submit_button('Guardar Token'); ?>
        </form>
    </div>
</div>
