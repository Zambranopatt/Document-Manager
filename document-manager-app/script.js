// Document Manager App
class DocumentManager {
    constructor() {
        this.documents = JSON.parse(localStorage.getItem('documents')) || [];
        this.folders = JSON.parse(localStorage.getItem('folders')) || [
            { id: 'root', name: 'All Documents', parent: null }
        ];
        this.currentFolder = 'root';
        this.starredDocuments = JSON.parse(localStorage.getItem('starredDocuments')) || [];
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderFolders();
        this.renderDocuments();
        this.updateFolderPath();
        this.updateUploadFolderSelect();
        this.updateParentFolderSelect();
    }

    setupEventListeners() {
        // Upload modal
        document.getElementById('uploadBtn').addEventListener('click', () => {
            document.getElementById('uploadModal').style.display = 'flex';
        });
        
        document.getElementById('closeModal').addEventListener('click', () => {
            document.getElementById('uploadModal').style.display = 'none';
        });
        
        document.getElementById('cancelUpload').addEventListener('click', () => {
            document.getElementById('uploadModal').style.display = 'none';
        });
        
        // New folder modal
        document.getElementById('newFolderBtn').addEventListener('click', () => {
            document.getElementById('folderModal').style.display = 'flex';
        });
        
        document.getElementById('closeFolderModal').addEventListener('click', () => {
            document.getElementById('folderModal').style.display = 'none';
        });
        
        document.getElementById('cancelFolder').addEventListener('click', () => {
            document.getElementById('folderModal').style.display = 'none';
        });
        
        // File upload
        document.getElementById('dropArea').addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });
        
        document.getElementById('fileInput').addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
        });
        
        const dropArea = document.getElementById('dropArea');
        dropArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropArea.style.borderColor = 'var(--primary)';
            dropArea.style.backgroundColor = 'rgba(67, 97, 238, 0.05)';
        });
        
        dropArea.addEventListener('dragleave', () => {
            dropArea.style.borderColor = '#dee2e6';
            dropArea.style.backgroundColor = 'transparent';
        });
        
        dropArea.addEventListener('drop', (e) => {
            e.preventDefault();
            dropArea.style.borderColor = '#dee2e6';
            dropArea.style.backgroundColor = 'transparent';
            
            if (e.dataTransfer.files.length) {
                this.handleFiles(e.dataTransfer.files);
            }
        });
        
        // Confirm upload
        document.getElementById('confirmUpload').addEventListener('click', () => {
            this.handleUpload();
        });
        
        // Confirm folder creation
        document.getElementById('confirmFolder').addEventListener('click', () => {
            this.createFolder();
        });
        
        // Search functionality
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.filterDocuments(e.target.value);
        });
        
        // View options
        document.getElementById('gridView').addEventListener('click', () => {
            document.getElementById('gridView').classList.add('active');
            document.getElementById('listView').classList.remove('active');
            document.getElementById('documentsContainer').classList.remove('list-view');
        });
        
        document.getElementById('listView').addEventListener('click', () => {
            document.getElementById('listView').classList.add('active');
            document.getElementById('gridView').classList.remove('active');
            document.getElementById('documentsContainer').classList.add('list-view');
        });
        
        // Close modals when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target === document.getElementById('uploadModal')) {
                document.getElementById('uploadModal').style.display = 'none';
            }
            if (e.target === document.getElementById('folderModal')) {
                document.getElementById('folderModal').style.display = 'none';
            }
        });
    }

    handleFiles(files) {
        // In a real app, you would upload files to a server
        // For this demo, we'll simulate file processing
        const fileList = document.createElement('ul');
        fileList.style.marginTop = '10px';
        
        Array.from(files).forEach(file => {
            const listItem = document.createElement('li');
            listItem.textContent = `${file.name} (${this.formatFileSize(file.size)})`;
            fileList.appendChild(listItem);
        });
        
        const dropArea = document.getElementById('dropArea');
        const existingList = dropArea.querySelector('ul');
        if (existingList) {
            dropArea.removeChild(existingList);
        }
        
        dropArea.appendChild(fileList);
    }

    handleUpload() {
        const files = document.getElementById('fileInput').files;
        const folderId = document.getElementById('uploadFolder').value;
        
        if (files.length === 0) {
            this.showToast('Please select at least one file', 'error');
            return;
        }
        
        Array.from(files).forEach(file => {
            const newDoc = {
                id: Date.now() + Math.random(),
                name: file.name,
                type: this.getFileType(file.name),
                size: file.size,
                date: new Date().toISOString(),
                folder: folderId,
                starred: false
            };
            
            this.documents.push(newDoc);
        });
        
        this.saveToLocalStorage();
        this.renderDocuments();
        document.getElementById('uploadModal').style.display = 'none';
        document.getElementById('fileInput').value = '';
        
        // Clear file list from drop area
        const dropArea = document.getElementById('dropArea');
        const fileList = dropArea.querySelector('ul');
        if (fileList) {
            dropArea.removeChild(fileList);
        }
        
        this.showToast(`${files.length} file(s) uploaded successfully!`);
    }

    createFolder() {
        const folderName = document.getElementById('folderName').value;
        const parentFolder = document.getElementById('parentFolder').value;
        
        if (!folderName) {
            this.showToast('Please enter a folder name', 'error');
            return;
        }
        
        const newFolder = {
            id: 'folder_' + Date.now(),
            name: folderName,
            parent: parentFolder
        };
        
        this.folders.push(newFolder);
        this.saveToLocalStorage();
        this.renderFolders();
        this.updateUploadFolderSelect();
        this.updateParentFolderSelect();
        document.getElementById('folderModal').style.display = 'none';
        document.getElementById('folderName').value = '';
        
        this.showToast('Folder created successfully!');
    }

    renderFolders() {
        const foldersList = document.getElementById('foldersList');
        const fileTypesList = document.getElementById('fileTypesList');
        
        // Clear existing lists
        foldersList.innerHTML = '';
        fileTypesList.innerHTML = '';
        
        // Add root folder
        const rootItem = document.createElement('li');
        rootItem.innerHTML = `
            <a href="#" class="${this.currentFolder === 'root' ? 'active' : ''}" data-folder="root">
                <i class="fas fa-folder"></i> All Documents
            </a>
        `;
        rootItem.querySelector('a').addEventListener('click', (e) => {
            e.preventDefault();
            this.navigateToFolder('root');
        });
        foldersList.appendChild(rootItem);
        
        // Add other folders
        this.folders.filter(f => f.id !== 'root').forEach(folder => {
            const folderItem = document.createElement('li');
            folderItem.innerHTML = `
                <a href="#" class="${this.currentFolder === folder.id ? 'active' : ''}" data-folder="${folder.id}">
                    <i class="fas fa-folder"></i> ${folder.name}
                </a>
            `;
            folderItem.querySelector('a').addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateToFolder(folder.id);
            });
            foldersList.appendChild(folderItem);
        });
        
        // Add file type filters
        const fileTypes = [
            { type: 'doc', name: 'Documents', icon: 'fa-file-word' },
            { type: 'pdf', name: 'PDFs', icon: 'fa-file-pdf' },
            { type: 'image', name: 'Images', icon: 'fa-file-image' },
            { type: 'sheet', name: 'Spreadsheets', icon: 'fa-file-excel' },
            { type: 'slide', name: 'Presentations', icon: 'fa-file-powerpoint' },
            { type: 'other', name: 'Other Files', icon: 'fa-file' }
        ];
        
        fileTypes.forEach(fileType => {
            const typeItem = document.createElement('li');
            typeItem.innerHTML = `
                <a href="#" data-type="${fileType.type}">
                    <i class="fas ${fileType.icon}"></i> ${fileType.name}
                </a>
            `;
            typeItem.querySelector('a').addEventListener('click', (e) => {
                e.preventDefault();
                this.filterByType(fileType.type);
            });
            fileTypesList.appendChild(typeItem);
        });
    }

    renderDocuments() {
        const documentsContainer = document.getElementById('documentsContainer');
        documentsContainer.innerHTML = '';
        
        let filteredDocuments = this.documents;
        
        // Filter by current folder
        if (this.currentFolder !== 'root') {
            filteredDocuments = filteredDocuments.filter(doc => doc.folder === this.currentFolder);
        }
        
        // If no documents, show empty state
        if (filteredDocuments.length === 0) {
            documentsContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-folder-open"></i>
                    <h3>No documents found</h3>
                    <p>Upload your first document to get started</p>
                </div>
            `;
            return;
        }
        
        // Render documents
        filteredDocuments.forEach(doc => {
            const docElement = this.createDocumentElement(doc);
            documentsContainer.appendChild(docElement);
        });
    }

    createDocumentElement(doc) {
        const docCard = document.createElement('div');
        docCard.className = 'document-card';
        
        // Get icon based on document type
        let icon = 'fa-file';
        if (doc.type === 'pdf') icon = 'fa-file-pdf';
        else if (doc.type === 'image') icon = 'fa-file-image';
        else if (doc.type === 'sheet') icon = 'fa-file-excel';
        else if (doc.type === 'slide') icon = 'fa-file-powerpoint';
        else if (doc.type === 'doc') icon = 'fa-file-word';
        
        docCard.innerHTML = `
            <div class="document-thumbnail">
                <i class="fas ${icon}"></i>
            </div>
            <div class="document-info">
                <div class="document-name">${doc.name}</div>
                <div class="document-meta">
                    <span>${this.formatFileSize(doc.size)}</span>
                    <span>${this.formatDate(doc.date)}</span>
                </div>
                <div class="document-actions">
                    <button class="action-btn star-btn ${doc.starred ? 'starred' : ''}" data-id="${doc.id}">
                        <i class="fas fa-star"></i>
                    </button>
                    <button class="action-btn download-btn" data-id="${doc.id}">
                        <i class="fas fa-download"></i>
                    </button>
                    <button class="action-btn delete-btn" data-id="${doc.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        
        // Add event listeners
        docCard.querySelector('.star-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleStar(doc.id);
        });
        
        docCard.querySelector('.download-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.downloadDocument(doc);
        });
        
        docCard.querySelector('.delete-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteDocument(doc.id);
        });
        
        docCard.addEventListener('click', () => {
            // In a real app, this would open the document
            this.showToast(`Opening ${doc.name}`);
        });
        
        return docCard;
    }

    navigateToFolder(folderId) {
        this.currentFolder = folderId;
        this.renderDocuments();
        this.renderFolders();
        this.updateFolderPath();
        
        // Update current folder title
        const folder = this.folders.find(f => f.id === folderId);
        document.getElementById('currentFolderTitle').textContent = folder ? folder.name : 'All Documents';
    }

    updateFolderPath() {
        const folderPath = document.getElementById('folderPath');
        folderPath.innerHTML = '';
        
        if (this.currentFolder === 'root') {
            const rootItem = document.createElement('div');
            rootItem.className = 'folder-path-item';
            rootItem.innerHTML = '<i class="fas fa-home"></i> All Documents';
            folderPath.appendChild(rootItem);
            return;
        }
        
        // Build path from current folder to root
        const path = [];
        let current = this.folders.find(f => f.id === this.currentFolder);
        
        while (current) {
            path.unshift(current);
            current = current.parent ? this.folders.find(f => f.id === current.parent) : null;
        }
        
        // Add root item
        const rootItem = document.createElement('div');
        rootItem.className = 'folder-path-item';
        rootItem.innerHTML = '<i class="fas fa-home"></i> All Documents';
        rootItem.addEventListener('click', () => this.navigateToFolder('root'));
        folderPath.appendChild(rootItem);
        
        // Add path items
        path.forEach(folder => {
            const separator = document.createElement('div');
            separator.innerHTML = '<i class="fas fa-chevron-right"></i>';
            folderPath.appendChild(separator);
            
            const folderItem = document.createElement('div');
            folderItem.className = 'folder-path-item';
            folderItem.innerHTML = `<i class="fas fa-folder"></i> ${folder.name}`;
            folderItem.addEventListener('click', () => this.navigateToFolder(folder.id));
            folderPath.appendChild(folderItem);
        });
    }

    updateUploadFolderSelect() {
        const uploadFolderSelect = document.getElementById('uploadFolder');
        uploadFolderSelect.innerHTML = '';
        
        this.folders.forEach(folder => {
            const option = document.createElement('option');
            option.value = folder.id;
            option.textContent = folder.name;
            uploadFolderSelect.appendChild(option);
        });
    }

    updateParentFolderSelect() {
        const parentFolderSelect = document.getElementById('parentFolder');
        parentFolderSelect.innerHTML = '';
        
        this.folders.forEach(folder => {
            const option = document.createElement('option');
            option.value = folder.id;
            option.textContent = folder.name;
            parentFolderSelect.appendChild(option);
        });
    }

    toggleStar(documentId) {
        const doc = this.documents.find(d => d.id === documentId);
        if (doc) {
            doc.starred = !doc.starred;
            this.saveToLocalStorage();
            this.renderDocuments();
            
            if (doc.starred) {
                this.showToast('Document starred');
            } else {
                this.showToast('Document unstarred');
            }
        }
    }

    downloadDocument(doc) {
        // In a real app, this would download the actual file
        // For this demo, we'll create a dummy download
        const blob = new Blob([`This is a dummy file representing ${doc.name}`], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.name;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast(`Downloading ${doc.name}`);
    }

    deleteDocument(documentId) {
        if (confirm('Are you sure you want to delete this document?')) {
            this.documents = this.documents.filter(d => d.id !== documentId);
            this.saveToLocalStorage();
            this.renderDocuments();
            this.showToast('Document deleted');
        }
    }

    filterDocuments(searchTerm) {
        const documents = document.querySelectorAll('.document-card');
        
        documents.forEach(doc => {
            const docName = doc.querySelector('.document-name').textContent.toLowerCase();
            if (docName.includes(searchTerm.toLowerCase())) {
                doc.style.display = 'block';
            } else {
                doc.style.display = 'none';
            }
        });
    }

    filterByType(type) {
        const documents = document.querySelectorAll('.document-card');
        
        documents.forEach(doc => {
            const docType = doc.dataset.type;
            if (type === 'other') {
                if (!['doc', 'pdf', 'image', 'sheet', 'slide'].includes(docType)) {
                    doc.style.display = 'block';
                } else {
                    doc.style.display = 'none';
                }
            } else if (docType === type) {
                doc.style.display = 'block';
            } else {
                doc.style.display = 'none';
            }
        });
    }

    getFileType(filename) {
        const ext = filename.split('.').pop().toLowerCase();
        
        if (['doc', 'docx', 'txt', 'rtf'].includes(ext)) return 'doc';
        if (['pdf'].includes(ext)) return 'pdf';
        if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg'].includes(ext)) return 'image';
        if (['xls', 'xlsx', 'csv'].includes(ext)) return 'sheet';
        if (['ppt', 'pptx'].includes(ext)) return 'slide';
        
        return 'other';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    formatDate(dateString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString(undefined, options);
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastMessage = document.getElementById('toastMessage');
        
        toastMessage.textContent = message;
        
        // Set color based on type
        if (type === 'error') {
            toast.style.background = 'var(--danger)';
        } else {
            toast.style.background = 'var(--success)';
        }
        
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    saveToLocalStorage() {
        localStorage.setItem('documents', JSON.stringify(this.documents));
        localStorage.setItem('folders', JSON.stringify(this.folders));
        localStorage.setItem('starredDocuments', JSON.stringify(this.starredDocuments));
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new DocumentManager();
});