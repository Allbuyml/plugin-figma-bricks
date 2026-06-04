<?php
if (!defined('ABSPATH')) exit;
?>
<div class="wrap ftb-wrap">
    <h1>Guía de Uso: Figma to Bricks</h1>
    
    <div class="ftb-settings-card">
        <h2>1. Obtener el Token de Figma</h2>
        <p>Para que el plugin pueda leer tus diseños, necesitas un token de acceso personal.</p>
        <ol>
            <li>Abre <a href="https://www.figma.com" target="_blank">Figma</a> y entra a tu cuenta.</li>
            <li>Ve a tu menú de perfil y selecciona <strong>Settings</strong>.</li>
            <li>En la pestaña de <strong>Personal Access Tokens</strong>, haz clic en "Generate new token".</li>
            <li>Ponle un nombre (ej. "Bricks WP") y copia el código generado.</li>
            <li>Pega este código en la pestaña de <strong>Ajustes</strong> de este plugin.</li>
        </ol>

        <hr />

        <h2>2. Obtener la URL del Diseño</h2>
        <p>Puedes pegar la URL completa de tu proyecto de Figma o simplemente el ID.</p>
        <ul>
            <li><strong>URL Completa:</strong> <code>https://www.figma.com/design/abc123DEF456/Mi-Proyecto</code></li>
            <li><strong>Solo el ID:</strong> <code>abc123DEF456</code></li>
        </ul>

        <hr />

        <h2>3. Mapeo de Clases Globales</h2>
        <p>Este plugin es inteligente y tratará de reutilizar tus clases globales de Bricks Builder. Funciona en dos fases:</p>
        <ol>
            <li><strong>Por Nombre:</strong> Si nombras una capa en Figma igual que una clase en Bricks (ej. <code>.btn-primary</code>), se le asignará automáticamente.</li>
            <li><strong>Por Valor:</strong> Si no hay coincidencia de nombre, el sistema escaneará los estilos. Si el padding y la tipografía coinciden exactamente con una de tus clases de Bricks, la enlazará sin importar el nombre.</li>
        </ol>
    </div>
</div>
