function rgbToHex(color) {
    if (!color) return null;
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);
    return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

function getFillOpacity(fill) {
    if (!fill) return null;
    if (typeof fill.opacity === "number") return fill.opacity;
    return 1;
}

/**
 * Convierte los gradientStops de Figma al formato que entiende Bricks Builder.
 * Bricks espera: { gradient: { type, angle, stops: [{ color: hex, opacity, position }] } }
 */
function extractGradient(fill) {
    if (!fill.gradientStops || fill.gradientStops.length === 0) return null;

    // Calcular ángulo a partir del gradientHandlePositions si están disponibles
    let angle = 180; // por defecto: de arriba a abajo
    if (fill.gradientHandlePositions && fill.gradientHandlePositions.length >= 2) {
        const start = fill.gradientHandlePositions[0];
        const end = fill.gradientHandlePositions[1];
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        angle = Math.round(Math.atan2(dx, -dy) * (180 / Math.PI));
        if (angle < 0) angle += 360;
    }

    const stops = fill.gradientStops.map((stop) => ({
        color: rgbToHex(stop.color),
        opacity: typeof stop.color.a === 'number' ? stop.color.a : 1,
        position: Math.round(stop.position * 100)
    }));

    // Tipo de gradiente
    let type = 'linear';
    if (fill.type === 'GRADIENT_RADIAL') type = 'radial';
    else if (fill.type === 'GRADIENT_ANGULAR') type = 'conic';

    return { type, angle, stops };
}

function getBackground(node) {
    if (!node.fills || !node.fills[0]) return null;
    const fill = node.fills[0];
    if (fill.visible === false) return null;
    if (fill.color) return rgbToHex(fill.color);
    // Gradiente: devolver el primer color del stop para el fallback
    if (fill.gradientStops && fill.gradientStops.length > 0) {
        return rgbToHex(fill.gradientStops[0].color);
    }
    return null;
}

function getBackgroundOpacity(node) {
    if (!node.fills || !node.fills[0]) return null;
    const fill = node.fills[0];
    if (fill.visible === false) return null;
    return getFillOpacity(fill);
}

function getGradient(node) {
    if (!node.fills || !node.fills[0]) return null;
    const fill = node.fills[0];
    if (fill.visible === false) return null;
    if (fill.type && fill.type.startsWith('GRADIENT_')) {
        return extractGradient(fill);
    }
    return null;
}

function cleanFigmaNode(node) {
    return {
        id: node.id,
        name: node.name,
        // Normalizar todos los tipos de contenedor como FRAME
        type: (node.type === 'COMPONENT' || node.type === 'INSTANCE' || node.type === 'COMPONENT_SET' || node.type === 'GROUP')
            ? 'FRAME'
            : node.type,
        figmaType: node.type,

        text: node.characters || null,

        background: getBackground(node),
        backgroundOpacity: getBackgroundOpacity(node),
        // Gradiente completo (si aplica)
        gradient: getGradient(node),

        fillType: (node.fills && node.fills[0]) ? node.fills[0].type : null,

        blendMode: node.blendMode || null,
        opacity: node.opacity ?? null,
        layoutWrap: node.layoutWrap || null,

        borderColor:
            node.strokes && node.strokes[0] && node.strokes[0].color
                ? rgbToHex(node.strokes[0].color)
                : null,

        borderWidth:
            node.strokes &&
                node.strokes.length > 0 &&
                node.strokes[0].visible !== false &&
                node.strokes[0].color
                ? node.strokeWeight || null
                : null,
        cornerRadius: node.cornerRadius || null,

        width: node.absoluteBoundingBox?.width || null,
        height: node.absoluteBoundingBox?.height || null,
        // Coordenadas absolutas para ordenar por posición visual
        x: node.absoluteBoundingBox?.x || 0,
        y: node.absoluteBoundingBox?.y || 0,

        fontSize: node.style?.fontSize || null,
        fontFamily: node.style?.fontFamily || null,
        fontWeight: node.style?.fontWeight || null,
        textAlign: node.style?.textAlignHorizontal || null,

        layoutMode: node.layoutMode || null,
        primaryAxisSizingMode: node.primaryAxisSizingMode || null,
        counterAxisSizingMode: node.counterAxisSizingMode || null,
        itemSpacing: node.itemSpacing ?? null,

        paddingTop: node.paddingTop ?? null,
        paddingRight: node.paddingRight ?? null,
        paddingBottom: node.paddingBottom ?? null,
        paddingLeft: node.paddingLeft ?? null,

        counterAxisAlignItems: node.counterAxisAlignItems || null,
        primaryAxisAlignItems: node.primaryAxisAlignItems || null,

        isImage: (node.fills && node.fills[0] && node.fills[0].type === 'IMAGE'),

        children: node.children ? node.children.map(cleanFigmaNode) : []
    };
}

function transformFigmaFile(figmaData) {
    const page = figmaData.document.children[0];
    return {
        fileName: figmaData.name,
        pageName: page.name,
        // Ordenar por posición Y para asegurar orden visual correcto (arriba → abajo)
        sections: page.children.map(cleanFigmaNode).sort((a, b) => a.y - b.y)
    };
}

window.ftbTransformFigmaFile = transformFigmaFile;
