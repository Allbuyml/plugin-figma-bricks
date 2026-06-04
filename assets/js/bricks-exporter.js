function generateId() {
    return Math.random().toString(36).substring(2, 8);
}

function hexToRgba(hex, opacity) {
    const cleanHex = hex.replace("#", "");
    const r = parseInt(cleanHex.substring(0, 2), 16);
    const g = parseInt(cleanHex.substring(2, 4), 16);
    const b = parseInt(cleanHex.substring(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

function color(hex, opacity = null) {
    if (!hex) return undefined;
    const colorObj = { hex };
    if (opacity !== null && opacity < 1) {
        colorObj.rgb = hexToRgba(hex, opacity);
    }
    return colorObj;
}

function clean(obj) {
    return Object.fromEntries(
        Object.entries(obj).filter(([_, value]) => value !== undefined && value !== null)
    );
}

function createElement(name, parent = 0, settings = {}, label = null) {
    const element = {
        id: generateId(),
        name,
        parent,
        children: [],
        settings: clean(settings)
    };
    if (label) element.label = label;
    return element;
}

function getPlaceholderUrl() {
    return (typeof ftbData !== 'undefined' && ftbData.placeholder_url)
        ? ftbData.placeholder_url
        : '';
}

/**
 * Convierte los datos de gradiente del transformer al formato de Bricks Builder.
 * Bricks usa _background.gradient con color stops en formato hex/opacity.
 */
function buildBricksBackground(node) {
    if (node.gradient) {
        const g = node.gradient;
        // Bricks format for gradient
        const bricksGradient = {
            type: g.type || 'linear',
            angle: g.angle || 180,
            stops: (g.stops || []).map((stop, i) => ({
                color: {
                    hex: stop.color,
                    rgb: stop.opacity < 1 ? hexToRgba(stop.color, stop.opacity) : undefined
                },
                position: stop.position
            }))
        };
        return { gradient: bricksGradient };
    }

    if (node.background) {
        return { color: color(node.background, node.backgroundOpacity) };
    }

    return null;
}

function mapLayout(node) {
    const settings = {};

    // Background: soportar tanto color sólido como gradiente
    const bg = buildBricksBackground(node);
    if (bg) {
        settings._background = bg;
    }

    if (node.name && node.name.toLowerCase().includes("section")) {
        settings._width = "100%";
    } else if (node.width) {
        settings._width = `${Math.round(node.width)}px`;
    }

    if (node.layoutMode === "HORIZONTAL") {
        settings._display = "flex";
        settings._direction = "row";
    } else if (node.layoutMode === "VERTICAL") {
        settings._display = "flex";
        settings._direction = "column";
    }

    if (node.itemSpacing !== null && node.itemSpacing !== undefined) {
        if (node.layoutMode === "HORIZONTAL") {
            settings._columnGap = String(Math.round(node.itemSpacing));
        } else {
            settings._rowGap = String(Math.round(node.itemSpacing));
        }
    }

    if (
        node.paddingTop !== undefined ||
        node.paddingBottom !== undefined ||
        node.paddingLeft !== undefined ||
        node.paddingRight !== undefined
    ) {
        settings._padding = clean({
            top: node.paddingTop !== undefined && node.paddingTop !== null ? String(Math.round(node.paddingTop)) : undefined,
            right: node.paddingRight !== undefined && node.paddingRight !== null ? String(Math.round(node.paddingRight)) : undefined,
            bottom: node.paddingBottom !== undefined && node.paddingBottom !== null ? String(Math.round(node.paddingBottom)) : undefined,
            left: node.paddingLeft !== undefined && node.paddingLeft !== null ? String(Math.round(node.paddingLeft)) : undefined
        });
    }

    if (node.counterAxisAlignItems === "CENTER") {
        settings._alignItems = "center";
    }
    if (node.primaryAxisAlignItems === "CENTER") {
        settings._justifyContent = "center";
    }
    if (node.primaryAxisAlignItems === "SPACE_BETWEEN") {
        settings._justifyContent = "space-between";
    }

    // Heurística de dirección cuando Figma no la explicita
    if (!settings._direction && node.children && node.children.length >= 2) {
        // Ordenar hijos por Y para analizar la dirección correctamente
        const sorted = [...node.children].sort((a, b) => (a.y || 0) - (b.y || 0));
        const first = sorted[0];
        const second = sorted[1];
        const xDiff = Math.abs((second.x || 0) - (first.x || 0));
        const yDiff = Math.abs((second.y || 0) - (first.y || 0));
        if (xDiff > yDiff) {
            settings._display = "flex";
            settings._direction = "row";
            settings._columnGap = settings._columnGap || "32";
        } else {
            settings._display = "flex";
            settings._direction = "column";
            settings._rowGap = settings._rowGap || "32";
        }
    }

    // CSS customizado para opacidad y blend modes
    let customCss = "";
    if (node.opacity !== null && node.opacity !== undefined && node.opacity < 1) {
        customCss += `opacity:${node.opacity};`;
    }
    if (node.blendMode && node.blendMode !== "PASS_THROUGH" && node.blendMode !== "NORMAL") {
        customCss += `mix-blend-mode:${node.blendMode.toLowerCase()};`;
    }
    if (customCss) {
        settings._cssCustom = `%root%{${customCss}}`;
    }

    // Altura mínima para nodos pequeños con fondo
    if (node.background && node.height && node.height <= 120) {
        settings._height = `${Math.round(node.height)}px`;
        settings._heightMin = `${Math.round(node.height)}px`;
    }

    // Border radius
    if (node.cornerRadius) {
        settings._border = {
            radius: {
                top: String(Math.round(node.cornerRadius)),
                right: String(Math.round(node.cornerRadius)),
                bottom: String(Math.round(node.cornerRadius)),
                left: String(Math.round(node.cornerRadius))
            }
        };
    }

    // Grid para layouts tipo WRAP
    if (node.layoutWrap === "WRAP") {
        settings._display = "grid";
        settings._gridTemplateColumns = "repeat(3, 1fr)";
        settings._columnGap = `${node.itemSpacing || 32}px`;
        settings._rowGap = `${node.itemSpacing || 32}px`;
        delete settings._direction;
        delete settings._flexWrap;
    }

    return settings;
}

function mapTextNode(node, parentId) {
    const nodeName = node.name ? node.name.toLowerCase().trim() : "";

    let tag = null;
    if (nodeName.includes("h1")) tag = "h1";
    else if (nodeName.includes("h2")) tag = "h2";
    else if (nodeName.includes("h3")) tag = "h3";
    else if (nodeName.includes("h4")) tag = "h4";
    else if (nodeName.includes("h5")) tag = "h5";
    else if (nodeName.includes("h6")) tag = "h6";

    const isParagraph = nodeName === "p" || nodeName === "paragraph" ||
        nodeName.includes("rich text") || nodeName.includes("rich-text");
    const isSpan = nodeName === "span" || nodeName.includes("span");
    const isCopy = nodeName === "copy" || nodeName.includes("copy");
    const isHeading = tag || (!isParagraph && !isSpan && !isCopy && node.fontSize && Number(node.fontSize) >= 28);

    let elementName = "text-basic";
    if (isHeading) elementName = "heading";
    else if (isParagraph) elementName = "text";

    const textValue = isParagraph ? `<p>${node.text}</p>` : node.text;

    return createElement(
        elementName,
        parentId,
        {
            text: textValue,
            tag: tag || (isHeading ? "h2" : undefined),
            _typography: clean({
                color: color(node.background),
                "font-size": node.fontSize ? String(Math.round(node.fontSize)) : undefined,
                "font-family": node.fontFamily || undefined,
                "font-weight": node.fontWeight ? String(node.fontWeight) : undefined,
                "text-align":
                    node.textAlign === "LEFT" ? "left"
                        : node.textAlign === "RIGHT" ? "right"
                        : node.textAlign === "JUSTIFIED" ? "justify"
                        : "center"
            })
        }
    );
}

function findTextNode(node) {
    if (!node) return null;
    if (node.type === "TEXT") return node;
    if (node.children && node.children.length > 0) {
        for (const child of node.children) {
            const found = findTextNode(child);
            if (found) return found;
        }
    }
    return null;
}

function mapButtonNode(node, parentId) {
    const textNode = findTextNode(node);
    const settings = {
        text: textNode?.text || "Button",
        style: "custom",
        _background: node.background ? { color: color(node.background) } : undefined,
        _typography: clean({
            color: color(textNode?.background),
            "font-weight": textNode?.fontWeight ? String(textNode.fontWeight) : undefined,
            "font-size": textNode?.fontSize ? String(Math.round(textNode.fontSize)) : undefined,
            "font-family": textNode?.fontFamily || undefined
        }),
        _border: clean({
            radius: {
                top: node.cornerRadius ? String(Math.round(node.cornerRadius)) : "0",
                right: node.cornerRadius ? String(Math.round(node.cornerRadius)) : "0",
                bottom: node.cornerRadius ? String(Math.round(node.cornerRadius)) : "0",
                left: node.cornerRadius ? String(Math.round(node.cornerRadius)) : "0"
            },
            width: node.borderWidth ? {
                top: String(node.borderWidth),
                right: String(node.borderWidth),
                bottom: String(node.borderWidth),
                left: String(node.borderWidth)
            } : undefined,
            style: node.borderWidth ? "solid" : undefined,
            color: node.borderColor ? color(node.borderColor) : undefined
        }),
        _padding: clean({
            top: node.paddingTop !== null && node.paddingTop !== undefined ? String(Math.round(node.paddingTop)) : "0",
            right: node.paddingRight !== null && node.paddingRight !== undefined ? String(Math.round(node.paddingRight)) : "0",
            bottom: node.paddingBottom !== null && node.paddingBottom !== undefined ? String(Math.round(node.paddingBottom)) : "0",
            left: node.paddingLeft !== null && node.paddingLeft !== undefined ? String(Math.round(node.paddingLeft)) : "0"
        })
    };
    return createElement("button", parentId, settings);
}

function mapImageNode(node, parentId) {
    const placeholderUrl = getPlaceholderUrl();
    const w = node.width ? `${Math.round(node.width)}px` : "100%";
    const h = node.height ? `${Math.round(node.height)}px` : "200px";

    if (placeholderUrl) {
        return createElement(
            "image", parentId,
            {
                image: { url: placeholderUrl, external: true },
                _width: w,
                _height: h,
                _heightMin: h,
                _objectFit: "cover",
                _border: node.cornerRadius ? {
                    radius: {
                        top: String(Math.round(node.cornerRadius)),
                        right: String(Math.round(node.cornerRadius)),
                        bottom: String(Math.round(node.cornerRadius)),
                        left: String(Math.round(node.cornerRadius))
                    }
                } : undefined
            },
            node.name || "Image"
        );
    }

    return createElement(
        "div", parentId,
        {
            _background: { color: { hex: "#e5e7eb" } },
            _width: w,
            _height: h,
            _heightMin: h,
            _border: { radius: { top: "8", right: "8", bottom: "8", left: "8" } }
        },
        node.name || "Image Placeholder"
    );
}

function traverseNode(node, parentId, elements) {
    if (!node) return null;

    const nodeName = node.name ? node.name.toLowerCase() : "";

    // Ignorar capas puramente decorativas sin contenido
    const ignoredNames = ["mask-group", "overlay+shadow"];
    if (ignoredNames.some((n) => nodeName.includes(n))) {
        if (node.children && node.children.length > 0) {
            // Ordenar hijos por Y antes de procesar
            const sorted = [...node.children].sort((a, b) => (a.y || 0) - (b.y || 0));
            sorted.forEach((child) => traverseNode(child, parentId, elements));
        }
        return null;
    }

    // Detectar botones/links por nombre
    const isButtonLike = (
        nodeName === "button" || nodeName === "link" ||
        nodeName.startsWith("button ") || nodeName.startsWith("link ")
    ) && findTextNode(node);

    if (isButtonLike) {
        const button = mapButtonNode(node, parentId);
        elements.push(button);
        return button.id;
    }

    // Divisores (rectángulos muy delgados)
    if (node.figmaType === "RECTANGLE" && node.width && node.height && node.height <= 5) {
        const lineWidth = `${Math.round(node.width)}px`;
        const lineHeight = `${Math.max(1, Math.round(node.height))}px`;
        const divider = createElement(
            "div", parentId,
            {
                _background: node.background ? { color: color(node.background) } : undefined,
                _display: "block",
                _width: lineWidth,
                _widthMin: lineWidth,
                _height: lineHeight,
                _heightMin: lineHeight
            },
            node.name || "Divider"
        );
        elements.push(divider);
        return divider.id;
    }

    // Elipses/Círculos (íconos circulares de Figma)
    if (node.figmaType === "ELLIPSE" && node.width && node.height) {
        const size = `${Math.round(node.width)}px`;
        const circle = createElement(
            "div", parentId,
            {
                _background: node.background
                    ? { color: color(node.background, node.backgroundOpacity) }
                    : { color: { hex: "#cbd5e1" } },
                _width: size,
                _height: size,
                _heightMin: size,
                _border: {
                    radius: { top: "50%", right: "50%", bottom: "50%", left: "50%" }
                }
            },
            node.name || "Circle"
        );
        elements.push(circle);
        return circle.id;
    }

    // Imágenes reales de Figma (relleno tipo IMAGE)
    if (node.isImage || node.fillType === 'IMAGE') {
        const img = mapImageNode(node, parentId);
        elements.push(img);
        return img.id;
    }

    // Nodos visuales vacíos con nombre que sugiere imagen
    const isEmptyVisual =
        (!node.children || node.children.length === 0) &&
        (nodeName.includes("logo") || nodeName.includes("image") ||
         nodeName.includes("icon") || nodeName.includes("photo") ||
         nodeName.includes("thumbnail") || nodeName.includes("avatar")) &&
        node.width && node.height;

    if (isEmptyVisual) {
        const img = mapImageNode(node, parentId);
        elements.push(img);
        return img.id;
    }

    // Vectores y polígonos (íconos SVG)
    if (node.figmaType === "VECTOR" || node.figmaType === "POLYGON" || node.figmaType === "STAR") {
        if (node.width && node.height) {
            const w = `${Math.round(node.width)}px`;
            const h = `${Math.round(node.height)}px`;
            const shape = createElement(
                "div", parentId,
                {
                    _background: node.background
                        ? { color: color(node.background, node.backgroundOpacity) }
                        : { color: { hex: "#cbd5e1" } },
                    _width: w,
                    _height: h,
                    _heightMin: h
                },
                node.name || "Icon"
            );
            elements.push(shape);
            return shape.id;
        }
        return null;
    }

    // Nodos de texto
    if (node.type === "TEXT") {
        const text = mapTextNode(node, parentId);
        elements.push(text);
        return text.id;
    }

    // Frames, Groups, Components, Instances (normalizados a FRAME en transformer.js)
    if (node.type === "FRAME") {
        const isSection = nodeName.includes("section");
        let elementName = "block";

        if (isSection) {
            elementName = "section";
        } else {
            const parentElement = elements.find((el) => el.id === parentId);
            if (parentElement && parentElement.name === "section") {
                elementName = "container";
            }
        }

        const element = createElement(
            elementName,
            parentId,
            mapLayout(node),
            node.name
        );
        elements.push(element);

        if (node.children && node.children.length > 0) {
            // Ordenar hijos por coordenada Y para respetar el orden visual
            const sortedChildren = [...node.children].sort((a, b) => (a.y || 0) - (b.y || 0));
            sortedChildren.forEach((child) => {
                const childId = traverseNode(child, element.id, elements);
                if (childId) element.children.push(childId);
            });
        }

        return element.id;
    }

    // Tipo desconocido con hijos: bloque genérico que sí procesa sus hijos
    if (node.children && node.children.length > 0) {
        const fallback = createElement("block", parentId, mapLayout(node), node.name);
        elements.push(fallback);
        const sortedChildren = [...node.children].sort((a, b) => (a.y || 0) - (b.y || 0));
        sortedChildren.forEach((child) => {
            const childId = traverseNode(child, fallback.id, elements);
            if (childId) fallback.children.push(childId);
        });
        return fallback.id;
    }

    return null;
}

function findSections(nodes) {
    let sections = [];

    function search(node) {
        const nodeName = node.name ? node.name.toLowerCase() : "";
        if (nodeName.includes("section")) {
            sections.push(node);
            return;
        }
        if (node.children && node.children.length > 0) {
            node.children.forEach(search);
        }
    }

    nodes.forEach(search);

    if (sections.length === 0) {
        sections = nodes.filter((n) => n.type === "FRAME");
    }

    // Ordenar secciones por coordenada Y (posición visual real de arriba a abajo)
    return sections.sort((a, b) => (a.y || 0) - (b.y || 0));
}

function exportToBricks(cleanFigmaData) {
    const elements = [];
    const sections = findSections(cleanFigmaData.sections);

    sections.forEach((section) => {
        traverseNode(section, 0, elements);
    });

    return {
        id: 1,
        name: "figma-to-bricks",
        title: cleanFigmaData.fileName,
        type: "",
        content: elements,
        templateType: "",
        global_classes: []
    };
}

window.ftbExportToBricks = exportToBricks;
