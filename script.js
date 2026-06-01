document.addEventListener('DOMContentLoaded', () => {
    // Localization
    const translations = {
        en: {
            app_title: "Image to PDF",
            dropzone_title: "Drag & Drop Images Here",
            dropzone_subtitle: "or Click to Browse",
            preview_title: "Selected Images",
            clear_all: "Clear All",
            settings_title: "PDF Settings",
            orientation: "Orientation",
            portrait: "Portrait",
            landscape: "Landscape",
            page_size: "Page Size",
            size_a4: "A4",
            size_letter: "Letter",
            size_legal: "Legal",
            image_fit: "Image Fit",
            fit_page: "Fit to Page",
            fill_page: "Fill Page",
            original_size: "Original Size",
            convert_btn: "Convert to PDF"
        },
        ar: {
            app_title: "تحويل الصور إلى PDF",
            dropzone_title: "اسحب وأفلت الصور هنا",
            dropzone_subtitle: "أو انقر للتصفح",
            preview_title: "الصور المحددة",
            clear_all: "مسح الكل",
            settings_title: "إعدادات PDF",
            orientation: "الاتجاه",
            portrait: "طولي",
            landscape: "عرضي",
            page_size: "حجم الصفحة",
            size_a4: "A4",
            size_letter: "Letter",
            size_legal: "Legal",
            image_fit: "ملاءمة الصورة",
            fit_page: "ملاءمة للصفحة",
            fill_page: "ملء الصفحة",
            original_size: "الحجم الأصلي",
            convert_btn: "تحويل إلى PDF"
        }
    };

    // State
    let currentLang = localStorage.getItem('lang') || 'en';
    let currentTheme = localStorage.getItem('theme') || 'light';
    let uploadedImages = []; // { id, dataUrl, file }
    let sortableInstance = null;

    // DOM Elements
    const langToggleBtn = document.getElementById('lang-toggle');
    const themeToggleBtn = document.getElementById('theme-toggle');
    const dropzone = document.getElementById('dropzone');
    const fileInput = document.getElementById('file-input');
    const previewSection = document.getElementById('preview-section');
    const imageGrid = document.getElementById('image-grid');
    const clearAllBtn = document.getElementById('clear-all-btn');
    const convertBtn = document.getElementById('convert-btn');
    const toastContainer = document.getElementById('toast-container');
    const progressContainer = document.getElementById('progress-container');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');

    // Init Theme and Lang
    setTheme(currentTheme);
    setLanguage(currentLang);

    // Event Listeners
    themeToggleBtn.addEventListener('click', () => {
        currentTheme = currentTheme === 'light' ? 'dark' : 'light';
        setTheme(currentTheme);
        localStorage.setItem('theme', currentTheme);
    });

    langToggleBtn.addEventListener('click', () => {
        currentLang = currentLang === 'en' ? 'ar' : 'en';
        setLanguage(currentLang);
        localStorage.setItem('lang', currentLang);
    });

    dropzone.addEventListener('click', () => fileInput.click());
    
    // Drag and Drop Events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropzone.addEventListener(eventName, () => dropzone.classList.add('dragover'), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropzone.addEventListener(eventName, () => dropzone.classList.remove('dragover'), false);
    });

    dropzone.addEventListener('drop', (e) => {
        const files = e.dataTransfer.files;
        handleFiles(files);
    });

    fileInput.addEventListener('change', function() {
        handleFiles(this.files);
        this.value = ''; // Reset
    });

    clearAllBtn.addEventListener('click', () => {
        uploadedImages = [];
        updateUI();
    });

    convertBtn.addEventListener('click', generatePDF);

    // Core Functions
    function setTheme(theme) {
        document.body.setAttribute('data-theme', theme);
        const icon = themeToggleBtn.querySelector('i');
        if (theme === 'dark') {
            icon.className = 'ph ph-sun';
        } else {
            icon.className = 'ph ph-moon';
        }
    }

    function setLanguage(lang) {
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        
        const langText = langToggleBtn.querySelector('.lang-text');
        langText.textContent = lang === 'en' ? 'عربي' : 'English';
        
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (translations[lang] && translations[lang][key]) {
                el.textContent = translations[lang][key];
            }
        });
    }

    function handleFiles(files) {
        const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
        let addedCount = 0;
        let invalidCount = 0;
        const totalValidFiles = Array.from(files).filter(f => validTypes.includes(f.type)).length;

        if (totalValidFiles === 0) {
             showToast(currentLang === 'en' ? 'No valid images found.' : 'لم يتم العثور على صور صالحة.', 'error');
             return;
        }

        Array.from(files).forEach(file => {
            if (validTypes.includes(file.type)) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const id = 'img_' + Math.random().toString(36).substr(2, 9);
                    uploadedImages.push({
                        id,
                        file,
                        dataUrl: e.target.result
                    });
                    addedCount++;
                    if (addedCount === totalValidFiles) {
                        updateUI();
                        showToast(currentLang === 'en' ? `Successfully added ${addedCount} image(s)` : `تمت إضافة ${addedCount} صورة بنجاح`, 'success');
                    }
                };
                reader.readAsDataURL(file);
            } else {
                invalidCount++;
                showToast(currentLang === 'en' ? `Invalid file type: ${file.name}` : `نوع ملف غير صالح: ${file.name}`, 'error');
            }
        });
    }

    function updateUI() {
        if (uploadedImages.length > 0) {
            previewSection.classList.remove('hidden');
            convertBtn.removeAttribute('disabled');
            renderGrid();
        } else {
            previewSection.classList.add('hidden');
            convertBtn.setAttribute('disabled', 'true');
            imageGrid.innerHTML = '';
        }
    }

    function renderGrid() {
        imageGrid.innerHTML = '';
        uploadedImages.forEach((imgObj) => {
            const card = document.createElement('div');
            card.className = 'image-card';
            card.setAttribute('data-id', imgObj.id);
            
            const img = document.createElement('img');
            img.src = imgObj.dataUrl;
            
            const removeBtn = document.createElement('button');
            removeBtn.className = 'remove-btn';
            removeBtn.innerHTML = '<i class="ph ph-x"></i>';
            removeBtn.onclick = (e) => {
                e.stopPropagation();
                removeImage(imgObj.id);
            };
            
            card.appendChild(img);
            card.appendChild(removeBtn);
            imageGrid.appendChild(card);
        });

        // Initialize or update Sortable
        if (sortableInstance) {
            sortableInstance.destroy();
        }
        sortableInstance = new Sortable(imageGrid, {
            animation: 150,
            ghostClass: 'sortable-ghost',
            onEnd: function () {
                // Update array based on new DOM order
                const newOrder = [];
                imageGrid.querySelectorAll('.image-card').forEach(card => {
                    const id = card.getAttribute('data-id');
                    const imgObj = uploadedImages.find(i => i.id === id);
                    if (imgObj) newOrder.push(imgObj);
                });
                uploadedImages = newOrder;
            }
        });
    }

    function removeImage(id) {
        uploadedImages = uploadedImages.filter(img => img.id !== id);
        updateUI();
    }

    async function generatePDF() {
        if (uploadedImages.length === 0) return;

        // Get Settings
        const orientation = document.querySelector('input[name="orientation"]:checked').value; // 'p' or 'l'
        const pageSize = document.getElementById('page-size-select').value;
        const imageFit = document.getElementById('image-fit-select').value;

        // Page Size dimensions in mm
        const sizes = {
            a4: { w: 210, h: 297 },
            letter: { w: 215.9, h: 279.4 },
            legal: { w: 215.9, h: 355.6 }
        };

        let pdfW = orientation === 'p' ? sizes[pageSize].w : sizes[pageSize].h;
        let pdfH = orientation === 'p' ? sizes[pageSize].h : sizes[pageSize].w;

        // Show Progress
        convertBtn.classList.add('hidden');
        progressContainer.classList.remove('hidden');
        updateProgress(0);

        try {
            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF({
                orientation: orientation,
                unit: 'mm',
                format: pageSize
            });

            for (let i = 0; i < uploadedImages.length; i++) {
                const imgObj = uploadedImages[i];
                const img = new Image();
                
                // Wrap image loading in a promise
                await new Promise((resolve) => {
                    img.onload = resolve;
                    img.src = imgObj.dataUrl;
                });

                // Compress image slightly before adding to PDF to save space
                const compressedDataUrl = compressImage(img, 0.8, fileTypeToMime(imgObj.file.type));

                // Calculate dimensions based on fit option
                const imgRatio = img.width / img.height;
                const pdfRatio = pdfW / pdfH;
                
                let renderW, renderH, x = 0, y = 0;

                if (imageFit === 'fit') {
                    if (imgRatio > pdfRatio) {
                        renderW = pdfW;
                        renderH = pdfW / imgRatio;
                        y = (pdfH - renderH) / 2;
                    } else {
                        renderH = pdfH;
                        renderW = pdfH * imgRatio;
                        x = (pdfW - renderW) / 2;
                    }
                } else if (imageFit === 'fill') {
                    if (imgRatio > pdfRatio) {
                        renderH = pdfH;
                        renderW = pdfH * imgRatio;
                        x = (pdfW - renderW) / 2;
                    } else {
                        renderW = pdfW;
                        renderH = pdfW / imgRatio;
                        y = (pdfH - renderH) / 2;
                    }
                } else { // original
                    // Convert px to mm (assuming 96 dpi)
                    renderW = img.width * 0.264583;
                    renderH = img.height * 0.264583;
                    x = (pdfW - renderW) / 2;
                    y = (pdfH - renderH) / 2;
                }

                if (i > 0) {
                    pdf.addPage();
                }

                pdf.addImage(compressedDataUrl, getFormatString(imgObj.file.type), x, y, renderW, renderH);

                updateProgress(((i + 1) / uploadedImages.length) * 100);
            }

            pdf.save('converted.pdf');
            showToast(currentLang === 'en' ? 'PDF generated successfully!' : 'تم إنشاء ملف PDF بنجاح!', 'success');

        } catch (error) {
            console.error(error);
            showToast(currentLang === 'en' ? 'Error generating PDF' : 'حدث خطأ أثناء إنشاء PDF', 'error');
        } finally {
            // Reset Progress UI
            setTimeout(() => {
                progressContainer.classList.add('hidden');
                convertBtn.classList.remove('hidden');
                updateProgress(0);
            }, 1000);
        }
    }

    function updateProgress(percent) {
        const rounded = Math.round(percent);
        progressFill.style.width = rounded + '%';
        progressText.textContent = rounded + '%';
    }

    function compressImage(imgElement, quality, mimeType) {
        const canvas = document.createElement('canvas');
        canvas.width = imgElement.width;
        canvas.height = imgElement.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(imgElement, 0, 0, canvas.width, canvas.height);
        // Fallback to JPEG if type is unknown for jsPDF
        let type = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
        return canvas.toDataURL(type, quality);
    }

    function fileTypeToMime(type) {
        if (type === 'image/png') return 'image/png';
        if (type === 'image/webp') return 'image/webp';
        return 'image/jpeg';
    }

    function getFormatString(type) {
        if (type === 'image/png') return 'PNG';
        if (type === 'image/webp') return 'WEBP';
        return 'JPEG';
    }

    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let icon = type === 'success' ? '<i class="ph ph-check-circle" style="color: #10b981; font-size: 1.25rem;"></i>' : '<i class="ph ph-warning-circle" style="color: var(--danger-color); font-size: 1.25rem;"></i>';
        
        toast.innerHTML = `
            ${icon}
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('hiding');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }, 3000);
    }
});
