import { BASE_VARIABLES, OCEAN_BREEZE_THEME } from "./themes";

export function getHTMLWrapper(
    html: string,
    title = "Untitled",
    theme_style?: string,
    frameId?: string
) {
    const finalTheme = theme_style || OCEAN_BREEZE_THEME;
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@100;200;300;400;500;600;700;800&amp;display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700;800;900&amp;display=swap" rel="stylesheet">
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@200;300;400;500;600;700;800&amp;display=swap" rel="stylesheet">
<script src="https://cdn.tailwindcss.com"></script>
<script src="https://code.iconify.design/iconify-icon/1.0.8/iconify-icon.min.js"></script>
<style type="text/tailwindcss">
:root {${BASE_VARIABLES}${finalTheme}}
*, *::before, *::after { margin:0;padding:0;box-sizing:border-box; }
html, body {width:100%; min-height:100%;}
body{font-family:var(--font-sans);background:var(--background);color:var(--foreground); -webkit-font-smoothing:antialiased;}
#root {width:100%;min-height:100vh;}
* {scrollbar-width:none; -ms-overflow-style:none;}
*::-webkit-scrollbar {display:none;}
.builder-hover { box-shadow: inset 0 0 0 2px #3b82f6 !important; cursor: pointer !important; }
.builder-selected { box-shadow: inset 0 0 0 2px #2563eb !important; }
.builder-edit-mode * { pointer-events: auto !important; }
</style>
</head>
<body>
<div id="root">
<div class="relative" id="frame-content">
${html}
</div>
</div>
<script>
(()=>{
const fid = '${frameId}';
let isEditMode = false;
let currentHoveredEl = null;
let currentSelectedEl = null;
const rootEl = document.getElementById('root');
const contentEl = document.getElementById('frame-content');
let lastHeight = 0;
let heightCheckTimeout = null;

const getContentHeight = () => {
    if (!contentEl) return 800;
    const rect = contentEl.getBoundingClientRect();
    const styles = window.getComputedStyle(contentEl);
    const marginBottom = parseFloat(styles.marginBottom) || 0;
    return Math.ceil(rect.height + marginBottom);
};

const sendHeight = () => {
    const h = Math.max(getContentHeight(), 800);
    if (Math.abs(h - lastHeight) > 5) {
        lastHeight = h;
        parent.postMessage({type:'FRAME_HEIGHT', frameId:fid, height:h}, '*');
    }
};

setTimeout(sendHeight, 100);
setTimeout(sendHeight, 500);

const observer = new MutationObserver(() => {
    clearTimeout(heightCheckTimeout);
    heightCheckTimeout = setTimeout(sendHeight, 150);
});

if (contentEl) {
    observer.observe(contentEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['style','class'] });
}

const clearVisualStates = () => {
    if(currentHoveredEl) currentHoveredEl.classList.remove('builder-hover');
    if(currentSelectedEl) currentSelectedEl.classList.remove('builder-selected');
    currentHoveredEl = null;
};

const isValidTarget = (el) => {
    return el && el !== document.body && el !== rootEl && el !== document.documentElement && el !== contentEl;
};

const getNodeType = (el) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'img') return 'image';
    if (tag === 'a') return 'link';
    if (tag === 'button' || el.getAttribute('role') === 'button') return 'button';
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return 'input';
    if (['h1','h2','h3','h4','h5','h6'].includes(tag)) return 'heading';
    if (tag === 'p' || tag === 'span') return 'text';
    if (tag === 'div' || tag === 'section' || tag === 'article') return 'container';
    if (tag === 'svg' || tag === 'path' || tag === 'g') return 'icon';
    if (tag === 'ul' || tag === 'ol') return 'list';
    if (tag === 'li') return 'listitem';
    return 'element';
};

const getElementData = (el) => {
    const style = window.getComputedStyle(el);
    const nodeType = getNodeType(el);
    const data = {
        type: 'ELEMENT_SELECTED',
        frameId: fid,
        tagName: el.tagName,
        nodeType: nodeType,
        text: el.innerText || el.value || el.alt || el.getAttribute('aria-label') || '',
        styles: {
            color: style.color,
            fontSize: style.fontSize,
            fontStyle: style.fontStyle,
            fontWeight: style.fontWeight,
            fontFamily: style.fontFamily,
            backgroundColor: style.backgroundColor,
            boxShadow: style.boxShadow,
            position: style.position,
            padding: style.padding,
            borderRadius: style.borderRadius,
            textDecoration: style.textDecoration,
            textAlign: style.textAlign,
            lineHeight: style.lineHeight,
            letterSpacing: style.letterSpacing,
            border: style.border,
            width: style.width,
            height: style.height,
            display: style.display,
            gap: style.gap,
            margin: style.margin,
            flexDirection: style.flexDirection,
            justifyContent: style.justifyContent,
            alignItems: style.alignItems
        }
    };
    if (nodeType === 'image') {
        data.imageSrc = el.src || '';
        data.imageAlt = el.alt || '';
        data.objectFit = style.objectFit;
    }
    if (nodeType === 'link') {
        data.href = el.href || '';
        data.target = el.target || '';
    }
    if (nodeType === 'button') {
        data.buttonType = el.type || 'button';
    }
    if (nodeType === 'input') {
        data.inputType = el.type || 'text';
        data.placeholder = el.placeholder || '';
    }
    if (nodeType === 'heading') {
        data.headingLevel = el.tagName.toLowerCase();
    }
    if (nodeType === 'container') {
        data.flexDirection = style.flexDirection;
        data.justifyContent = style.justifyContent;
        data.alignItems = style.alignItems;
    }
    return data;
};

window.addEventListener('message', (e) => {
    if (e.data.type === 'SET_EDIT_MODE') {
        const newMode = e.data.enabled;
        if (newMode !== isEditMode) {
            isEditMode = newMode;
            if (!isEditMode) {
                clearVisualStates();
                if (currentSelectedEl) currentSelectedEl = null;
                document.body.classList.remove('builder-edit-mode');
            } else {
                document.body.classList.add('builder-edit-mode');
            }
        }
    }
    
    if (e.data.type === 'UPDATE_ELEMENT_STYLES' && e.data.frameId === fid) {
        if (currentSelectedEl) {
            const updates = e.data.updates || {};
            Object.entries(updates).forEach(([prop, value]) => {
                if (value === undefined || value === null) return;
                if (prop === 'textDecoration') currentSelectedEl.style.textDecoration = value;
                else if (prop === 'fontWeight') currentSelectedEl.style.fontWeight = value;
                else if (prop === 'fontStyle') currentSelectedEl.style.fontStyle = value;
                else if (prop === 'backgroundColor' && value === 'transparent') currentSelectedEl.style.backgroundColor = 'transparent';
                else if (prop === 'textAlign') currentSelectedEl.style.textAlign = value;
                else if (prop === 'objectFit') currentSelectedEl.style.objectFit = value;
                else if (prop === 'borderRadius') currentSelectedEl.style.borderRadius = value;
                else if (prop === 'padding') currentSelectedEl.style.padding = value;
                else if (prop === 'margin') currentSelectedEl.style.margin = value;
                else if (prop === 'width') currentSelectedEl.style.width = value;
                else if (prop === 'height') currentSelectedEl.style.height = value;
                else if (prop === 'border') currentSelectedEl.style.border = value;
                else if (prop === 'boxShadow') currentSelectedEl.style.boxShadow = value;
                else if (prop === 'gap') currentSelectedEl.style.gap = value;
                else currentSelectedEl.style[prop] = value;
            });
            if (e.data.nodeUpdates) {
                const nu = e.data.nodeUpdates;
                if (nu.imageSrc !== undefined) currentSelectedEl.src = nu.imageSrc;
                if (nu.imageAlt !== undefined) currentSelectedEl.alt = nu.imageAlt;
                if (nu.href !== undefined) currentSelectedEl.href = nu.href;
                if (nu.placeholder !== undefined) currentSelectedEl.placeholder = nu.placeholder;
            }
            if (e.data.textContent !== undefined) {
                currentSelectedEl.textContent = e.data.textContent;
            }
            clearTimeout(heightCheckTimeout);
            heightCheckTimeout = setTimeout(sendHeight, 150);
        }
    }
    
    if (e.data.type === 'CLEAR_SELECTION' && e.data.frameId === fid) {
        clearVisualStates();
        currentSelectedEl = null;
    }
});

document.body.addEventListener('mouseover', (e) => {
    if (!isEditMode) return;
    if (currentHoveredEl && currentHoveredEl !== currentSelectedEl) {
        currentHoveredEl.classList.remove('builder-hover');
    }
    currentHoveredEl = e.target;
    if (isValidTarget(currentHoveredEl) && currentHoveredEl !== currentSelectedEl) {
        currentHoveredEl.classList.add('builder-hover');
    }
});

document.body.addEventListener('mouseout', (e) => {
    if (!isEditMode) return;
    if (currentHoveredEl && currentHoveredEl !== currentSelectedEl) {
        currentHoveredEl.classList.remove('builder-hover');
    }
    currentHoveredEl = null;
});

document.body.addEventListener('click', (e) => {
    if (!isEditMode) return;
    e.preventDefault();
    e.stopPropagation();
    
    const target = e.target;
    if (!isValidTarget(target)) return;
    
    if (currentSelectedEl && currentSelectedEl !== target) {
        currentSelectedEl.classList.remove('builder-selected');
    }
    
    currentSelectedEl = target;
    currentHoveredEl = null;
    currentSelectedEl.classList.remove('builder-hover');
    currentSelectedEl.classList.add('builder-selected');

    parent.postMessage(getElementData(currentSelectedEl), '*');
}, true);
})();
</script>
</body>
</html>`;
}