const canvas = new fabric.Canvas('drawingCanvas', {
    width: window.innerWidth, height: window.innerHeight,
    isDrawingMode: false, selection: true
});

const toolbar = document.getElementById('toolbar');
const toolButtons = document.querySelectorAll('.icon-btn');
const customCursor = document.getElementById('customCursor');
let currentTool = 'select';

// Tauri API
const invoke = window.__TAURI__ ? window.__TAURI__.core.invoke : null;

// === 1. Toolbar Dragging & Auto-Center ===
let isDraggingToolbar = false, dragStartX, dragStartY, initialLeft, initialTop;

document.getElementById('dragHandle').addEventListener('pointerdown', (e) => { 
    isDraggingToolbar = true; 
    dragStartX = e.clientX; dragStartY = e.clientY; 
    initialLeft = parseFloat(toolbar.style.left) || toolbar.getBoundingClientRect().left; 
    initialTop = parseFloat(toolbar.style.top) || toolbar.getBoundingClientRect().top;
    document.querySelectorAll('.floating-menu').forEach(m => m.classList.remove('show')); 
    toolbar.style.transform = 'none'; 
    e.stopPropagation(); 
});

document.addEventListener('pointermove', (e) => { 
    if (!isDraggingToolbar) return; 
    let newX = initialLeft + (e.clientX - dragStartX); 
    let newY = initialTop + (e.clientY - dragStartY);
    
    const rect = toolbar.getBoundingClientRect();
    if (newX < 0) newX = 0;
    if (newY < 0) newY = 0;
    if (newX + rect.width > window.innerWidth) newX = window.innerWidth - rect.width;
    if (newY + rect.height > window.innerHeight) newY = window.innerHeight - rect.height;

    toolbar.style.left = `${newX}px`; toolbar.style.top = `${newY}px`; 
});

document.addEventListener('pointerup', () => { isDraggingToolbar = false; });

document.getElementById('minimizeBtn').addEventListener('click', () => { 
    toolbar.classList.toggle('minimized'); 
    document.querySelectorAll('.floating-menu').forEach(m => m.classList.remove('show')); 
});

// === 2. Dynamic Toolbar Bounds Tracking for Pan Mode ===
function updateRustBounds() {
    if (!invoke || currentTool !== 'pan') return;
    
    const tRect = toolbar.getBoundingClientRect();
    let minX = tRect.left;
    let minY = tRect.top;
    let maxX = tRect.right;
    let maxY = tRect.bottom;

    document.querySelectorAll('.floating-menu.show').forEach(menu => {
        const mRect = menu.getBoundingClientRect();
        minX = Math.min(minX, mRect.left);
        minY = Math.min(minY, mRect.top);
        maxX = Math.max(maxX, mRect.right);
        maxY = Math.max(maxY, mRect.bottom);
    });

    invoke('update_toolbar_bounds', {
        x: minX - 15, y: minY - 15, width: (maxX - minX) + 30, height: (maxY - minY) + 30
    });
}
setInterval(updateRustBounds, 50);

// === 3. Undo / Redo Engine ===
let history = []; 
let historyIndex = -1; 
let isHistoryAction = false;

function saveHistory() {
    if (isHistoryAction) return;
    if (historyIndex < history.length - 1) history = history.slice(0, historyIndex + 1);
    history.push(JSON.stringify(canvas));
    historyIndex++;
}

canvas.on('object:added', saveHistory);
canvas.on('object:modified', saveHistory);
canvas.on('object:removed', saveHistory);
canvas.on('path:created', saveHistory);
saveHistory(); // शुरुवाती खाली पेज सेव करें

document.getElementById('undoBtn').addEventListener('click', () => {
    if (historyIndex > 0) {
        isHistoryAction = true; historyIndex--;
        canvas.loadFromJSON(history[historyIndex], () => { canvas.renderAll(); isHistoryAction = false; });
    }
});

document.getElementById('redoBtn').addEventListener('click', () => {
    if (historyIndex < history.length - 1) {
        isHistoryAction = true; historyIndex++;
        canvas.loadFromJSON(history[historyIndex], () => { canvas.renderAll(); isHistoryAction = false; });
    }
});

// === 4. Smart Menu Toggling ===
function toggleMenu(menuId, btn) {
    const menu = document.getElementById(menuId); 
    const isVisible = menu.classList.contains('show'); 
    document.querySelectorAll('.floating-menu').forEach(m => m.classList.remove('show'));
    
    if (!isVisible) {
        const btnRect = btn.getBoundingClientRect(); 
        menu.style.display = 'flex'; menu.style.opacity = '0'; menu.classList.add('show');
        const menuRect = menu.getBoundingClientRect(); 
        menu.classList.remove('show'); menu.style.opacity = '';

        let finalLeft = btnRect.left + (btnRect.width / 2) - (menuRect.width / 2); 
        let finalTop = btnRect.bottom + 10; 
        
        if (finalTop + menuRect.height > window.innerHeight) {
            finalTop = btnRect.top - menuRect.height - 10;
        }
        
        if (finalLeft + menuRect.width > window.innerWidth) finalLeft = window.innerWidth - menuRect.width - 15; 
        if (finalLeft < 15) finalLeft = 15;
        
        menu.style.left = `${finalLeft}px`; menu.style.top = `${finalTop}px`; 
        void menu.offsetWidth; menu.classList.add('show');
    }
}

document.getElementById('penBtn').addEventListener('click', (e) => { setTool('pen', e.currentTarget); toggleMenu('penMenu', e.currentTarget); });
document.getElementById('highlighterBtn').addEventListener('click', (e) => { setTool('highlighter', e.currentTarget); toggleMenu('highlighterMenu', e.currentTarget); });
document.getElementById('shapeBtn').addEventListener('click', (e) => { setTool('shape', e.currentTarget); toggleMenu('shapeMenu', e.currentTarget); });

// === 5. Custom Cursor Settings ===
const penColor = document.getElementById('penColor'), penSize = document.getElementById('penSize');
const highColor = document.getElementById('highlighterColor'), highSize = document.getElementById('highlighterSize');

function updateCursorStyle() {
    if (['select', 'pan', 'shape', 'text', 'sticky'].includes(currentTool)) {
        customCursor.style.display = 'none';
        return;
    }
    customCursor.style.display = 'block';
    let size = currentTool === 'eraser' ? 24 : (currentTool === 'highlighter' ? parseInt(highSize.value, 10) : parseInt(penSize.value, 10));
    let color = currentTool === 'eraser' ? 'rgba(255, 71, 87, 0.4)' : (currentTool === 'highlighter' ? highColor.value : penColor.value);
    
    customCursor.style.width = size + 'px';
    customCursor.style.height = size + 'px';
    customCursor.style.borderRadius = currentTool === 'eraser' ? '4px' : '50%';
    customCursor.style.border = currentTool === 'eraser' ? '2px solid #ff4757' : '1px solid rgba(0,0,0,0.5)';
    customCursor.style.backgroundColor = color;
    customCursor.style.opacity = currentTool === 'highlighter' ? '0.5' : '1';
}

const updateBrush = () => {
    if (currentTool === 'pen') {
        canvas.freeDrawingBrush = new fabric.PencilBrush(canvas);
        canvas.freeDrawingBrush.color = penColor.value;
        canvas.freeDrawingBrush.width = parseInt(penSize.value, 10);
    } else if (currentTool === 'highlighter') {
        canvas.freeDrawingBrush = new fabric.PencilBrush(canvas);
        canvas.freeDrawingBrush.color = highColor.value + '66'; 
        canvas.freeDrawingBrush.width = parseInt(highSize.value, 10);
    }
    updateCursorStyle();
};
penColor.addEventListener('input', updateBrush); penSize.addEventListener('input', updateBrush);
highColor.addEventListener('input', updateBrush); highSize.addEventListener('input', updateBrush);

// === 6. Tool Engine ===
function setTool(toolName, btnElement) {
    currentTool = toolName;
    toolButtons.forEach(btn => btn.classList.remove('active'));
    if(btnElement) btnElement.classList.add('active');

    canvas.isDrawingMode = false;
    canvas.selection = true;

    if (invoke) {
        invoke('set_pan_mode', { active: toolName === 'pan' });
    }

    if (toolName === 'select') {
        canvas.defaultCursor = 'default'; canvas.hoverCursor = 'move';
    } else if (toolName === 'pan') {
        canvas.defaultCursor = 'grab'; canvas.hoverCursor = 'grab'; canvas.selection = false;
    } else if (toolName === 'text' || toolName === 'sticky') {
        canvas.defaultCursor = 'text'; canvas.hoverCursor = 'text'; canvas.selection = false;
    } else if (toolName === 'shape') {
        canvas.defaultCursor = 'crosshair'; canvas.hoverCursor = 'crosshair'; canvas.selection = false;
    } else if (toolName === 'eraser') {
        canvas.defaultCursor = 'none'; canvas.hoverCursor = 'none'; canvas.selection = false;
    }

    if (toolName === 'pen' || toolName === 'highlighter') {
        canvas.isDrawingMode = true;
        canvas.freeDrawingCursor = 'none';
        updateBrush();
    }
    updateCursorStyle();
}

document.getElementById('selectBtn').addEventListener('click', (e) => setTool('select', e.currentTarget));
document.getElementById('eraserBtn').addEventListener('click', (e) => setTool('eraser', e.currentTarget));

canvas.on('mouse:move', function(options) {
    if (['pen', 'highlighter', 'eraser'].includes(currentTool)) {
        customCursor.style.left = options.e.clientX + 'px';
        customCursor.style.top = options.e.clientY + 'px';
    }
});
canvas.on('mouse:out', () => customCursor.style.opacity = '0');
canvas.on('mouse:over', () => { if (['pen', 'highlighter', 'eraser'].includes(currentTool)) customCursor.style.opacity = '1'; });

canvas.on('mouse:down', function(options) {
    document.querySelectorAll('.floating-menu').forEach(m => m.classList.remove('show'));
    if (currentTool === 'eraser' && options.target) canvas.remove(options.target);
});

// === 7. Shapes Engine ===
document.getElementById('insertShapeBtn').addEventListener('click', () => {
    const type = document.getElementById('shapeType').value;
    const strokeW = parseInt(document.getElementById('shapeSize').value, 10);
    const strokeC = document.getElementById('shapeStrokeColor').value;
    const fillC = document.getElementById('shapeEnableFill').checked ? document.getElementById('shapeFillColor').value : 'transparent';
    const center = canvas.getCenter();
    let newShape;

    document.getElementById('shapeMenu').classList.remove('show');

    const commonProps = { left: center.left, top: center.top, fill: fillC, stroke: strokeC, strokeWidth: strokeW, strokeUniform: true };

    if (type === 'rect') newShape = new fabric.Rect({ ...commonProps, width: 100, height: 100 });
    else if (type === 'circle') newShape = new fabric.Circle({ ...commonProps, radius: 50 });
    else if (type === 'oval') newShape = new fabric.Ellipse({ ...commonProps, rx: 70, ry: 40 });
    else if (type === 'triangle') newShape = new fabric.Triangle({ ...commonProps, width: 100, height: 100 });
    else if (type === 'line') newShape = new fabric.Line([0,0,150,0], { ...commonProps });
    else if (type === 'cube') newShape = new fabric.Path('M 20 0 L 80 0 L 60 20 L 0 20 z M 0 20 L 0 80 L 60 80 L 60 20 M 80 0 L 80 60 L 60 80', { ...commonProps, fill: 'transparent' });
    else if (type === 'cylinder') newShape = new fabric.Path('M 0 15 A 30 10 0 0 0 60 15 A 30 10 0 0 0 0 15 M 0 15 L 0 85 A 30 10 0 0 0 60 85 L 60 15', { ...commonProps, fill: 'transparent' });
    else if (type === 'cone') newShape = new fabric.Path('M 30 0 L 0 70 A 30 15 0 0 0 60 70 z', { ...commonProps, fill: 'transparent' });

    if(newShape) {
        canvas.add(newShape); canvas.setActiveObject(newShape);
        setTool('select', document.getElementById('selectBtn'));
    }
});

// === 8. Text, Sticky, Media & Actions ===
document.getElementById('textBtn').addEventListener('click', (e) => {
    setTool('text', e.currentTarget);
    const text = new fabric.IText('Type here...', { left: canvas.width / 2, top: canvas.height / 2, fontFamily: 'Inter', fill: '#000', fontSize: 24 });
    canvas.add(text); canvas.setActiveObject(text); setTool('select', document.getElementById('selectBtn'));
});

document.getElementById('stickyBtn').addEventListener('click', (e) => {
    setTool('sticky', e.currentTarget);
    const text = new fabric.IText('Note...', { left: canvas.width / 2, top: canvas.height / 2, fontFamily: 'Inter', fill: '#000', fontSize: 20, backgroundColor: '#f1c40f', padding: 15 });
    canvas.add(text); canvas.setActiveObject(text); setTool('select', document.getElementById('selectBtn'));
});

document.getElementById('mediaUpload').addEventListener('change', function(e) {
    const reader = new FileReader();
    reader.onload = function(f) {
        fabric.Image.fromURL(f.target.result, function(img) {
            img.scaleToWidth(300); img.set({ left: canvas.width / 2, top: canvas.height / 2 });
            canvas.add(img); canvas.setActiveObject(img);
            setTool('select', document.getElementById('selectBtn'));
        });
    };
    if (e.target.files[0]) reader.readAsDataURL(e.target.files[0]);
    e.target.value = '';
});

// Delete and Clear
function deleteSelected() { canvas.getActiveObjects().forEach(obj => canvas.remove(obj)); canvas.discardActiveObject(); }
document.getElementById('deleteBtn').addEventListener('click', deleteSelected);
window.addEventListener('keydown', (e) => { if ((e.key === 'Delete' || e.key === 'Backspace') && !canvas.getActiveObject()?.isEditing) deleteSelected(); });

// वन-क्लिक क्लियर बोर्ड (बिना मेनू के)
document.getElementById('clearAllBtn').addEventListener('click', () => { 
    canvas.clear(); 
    saveHistory(); 
});

// Pan Mode Toggle
document.getElementById('panBtn').addEventListener('click', (e) => {
    if (currentTool === 'pan') {
        setTool('select', document.getElementById('selectBtn'));
    } else {
        setTool('pan', e.currentTarget);
    }
});

// फोर्स एक्जिट बटन (Rust कमांड)
document.getElementById('closeBtn').addEventListener('click', () => { 
    if (invoke) invoke('exit_app'); 
});

// Auto-Center
window.addEventListener('resize', () => {
    const rect = toolbar.getBoundingClientRect();
    if (rect.left < 0 || rect.top < 0 || rect.right > window.innerWidth || rect.bottom > window.innerHeight) {
        toolbar.style.left = `${(window.innerWidth - rect.width) / 2}px`;
        toolbar.style.top = `${(window.innerHeight - rect.height) / 2}px`;
    }
    canvas.setWidth(window.innerWidth); 
    canvas.setHeight(window.innerHeight); 
    canvas.renderAll();
});