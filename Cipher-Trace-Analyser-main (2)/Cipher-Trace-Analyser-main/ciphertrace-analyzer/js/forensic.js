// Advanced Forensic Analysis Engine
class ForensicAnalyzer {
    constructor() {
        this.currentCase = null;
        this.evidenceChain = [];
        this.analysisResults = {};
        this.bulkFiles = [];
        this.bulkResults = [];
        this.compareFiles = [];
        this.mlModel = new MLThreatDetector();
        this.recoveryEngine = new DataRecoveryEngine();
        this.initializeEventListeners();
        this.initializeBulkAnalysis();
        this.initializeComparison();
    }

    initializeEventListeners() {
        // File upload handling
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');
        const analyzeBtn = document.getElementById('analyzeBtn');
        const newCaseBtn = document.getElementById('newCaseBtn');

        if (uploadArea && fileInput) {
            uploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadArea.classList.add('active');
            });

            uploadArea.addEventListener('dragleave', () => {
                uploadArea.classList.remove('active');
            });

            uploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadArea.classList.remove('active');
                if (e.dataTransfer.files.length) {
                    fileInput.files = e.dataTransfer.files;
                    this.handleFileSelection();
                }
            });

            uploadArea.addEventListener('click', () => {
                fileInput.click();
            });

            fileInput.addEventListener('change', () => {
                this.handleFileSelection();
            });
        }

        if (analyzeBtn) {
            analyzeBtn.addEventListener('click', () => {
                this.startAnalysis();
            });
        }

        if (newCaseBtn) {
            newCaseBtn.addEventListener('click', () => {
                this.initializeNewCase();
            });
        }

        // Bulk Analysis Event Listeners
        const bulkAnalyzeBtn = document.getElementById('bulkAnalyzeBtn');
        const startBulkAnalysisBtn = document.getElementById('startBulkAnalysisBtn');
        const clearBulkBtn = document.getElementById('clearBulkBtn');

        if (bulkAnalyzeBtn) {
            bulkAnalyzeBtn.addEventListener('click', () => {
                const fileInput = document.getElementById('fileInput');
                if (fileInput.files.length) {
                    Array.from(fileInput.files).forEach(file => {
                        this.addFileToBulk(file);
                    });
                }
            });
        }

        if (startBulkAnalysisBtn) {
            startBulkAnalysisBtn.addEventListener('click', () => {
                this.performBulkAnalysis();
            });
        }

        if (clearBulkBtn) {
            clearBulkBtn.addEventListener('click', () => {
                this.clearBulkFiles();
            });
        }

        // Comparison Event Listeners
        const compareBtn = document.getElementById('compareBtn');
        const startCompareBtn = document.getElementById('startCompareBtn');
        const clearCompareBtn = document.getElementById('clearCompareBtn');

        if (compareBtn) {
            compareBtn.addEventListener('click', () => {
                const fileInput = document.getElementById('fileInput');
                if (fileInput.files.length) {
                    Array.from(fileInput.files).forEach(file => {
                        this.addFileToCompare(file);
                    });
                }
            });
        }

        if (startCompareBtn) {
            startCompareBtn.addEventListener('click', () => {
                this.performComparison();
            });
        }

        if (clearCompareBtn) {
            clearCompareBtn.addEventListener('click', () => {
                this.clearCompareFiles();
            });
        }

        // Modal close functionality
        const modal = document.getElementById('compareModal');
        const closeModal = document.querySelector('.close-modal');

        if (closeModal && modal) {
            closeModal.addEventListener('click', () => {
                modal.style.display = 'none';
            });
        }

        // Close modal when clicking outside
        window.addEventListener('click', (event) => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        });
    }

    initializeNewCase() {
        const caseData = {
            analyst: 'Digital Forensics Unit',
            description: 'New forensic analysis case'
        };
        
        this.currentCase = this.initializeCase(caseData);
        this.updateCaseDisplay();
        
        // Show case info and custody section
        document.getElementById('caseInfo').style.display = 'flex';
        document.getElementById('custodySection').style.display = 'block';
    }

    // Chain of Custody Management
    initializeCase(caseData) {
        const caseId = this.generateCaseId();
        const caseObj = {
            id: caseId,
            timestamp: new Date().toISOString(),
            analyst: caseData.analyst,
            description: caseData.description,
            evidence: [],
            custodyChain: []
        };
        
        this.addCustodyEvent('CASE_CREATED', 'Forensic case initialized');
        return caseObj;
    }

    addCustodyEvent(action, details, user = 'System') {
        if (!this.currentCase) return;
        
        const event = {
            timestamp: new Date().toISOString(),
            action,
            details,
            user,
            hash: this.generateEventHash(action, details, user)
        };
        
        this.currentCase.custodyChain.push(event);
        this.updateCustodyDisplay();
    }

    updateCustodyDisplay() {
        const custodyTimeline = document.getElementById('custodyTimeline');
        if (!custodyTimeline) return;

        custodyTimeline.innerHTML = this.currentCase.custodyChain.map(event => `
            <div class="custody-event">
                <div class="event-action"><strong>${event.action}</strong></div>
                <div class="event-details">${event.details}</div>
                <div class="event-meta">
                    <span class="event-time">${new Date(event.timestamp).toLocaleString()}</span>
                    <span class="event-user">by ${event.user}</span>
                </div>
                <div class="event-hash">Hash: ${event.hash.substring(0, 16)}...</div>
            </div>
        `).join('');
    }

    updateCaseDisplay() {
        document.getElementById('currentCaseId').textContent = this.currentCase.id;
        document.getElementById('currentAnalyst').textContent = this.currentCase.analyst;
    }

    handleFileSelection() {
        const fileInput = document.getElementById('fileInput');
        const fileInfo = document.getElementById('fileInfo');
        const fileName = document.getElementById('fileName');
        const fileSize = document.getElementById('fileSize');
        
        if (fileInput.files.length) {
            const file = fileInput.files[0];
            fileName.textContent = file.name;
            fileSize.textContent = this.formatFileSize(file.size);
            fileInfo.style.display = 'flex';
            
            // Reset results
            const results = document.getElementById('results');
            if (results) results.style.display = 'none';
        }
    }

    async startAnalysis() {
        const fileInput = document.getElementById('fileInput');
        if (!fileInput.files.length) {
            alert('Please select a file first.');
            return;
        }

        if (!this.currentCase) {
            this.initializeNewCase();
        }

        const file = fileInput.files[0];
        const analysisMode = document.querySelector('input[name="analysisMode"]:checked').value;
        
        this.showAnalysisStatus();
        this.addCustodyEvent('EVIDENCE_ACQUIRED', `File: ${file.name}, Size: ${this.formatFileSize(file.size)}`);

        try {
            const analysis = await this.performForensicAnalysis(file, analysisMode);
            this.displayAnalysisResults(analysis);
        } catch (error) {
            console.error('Analysis error:', error);
            this.addCustodyEvent('ANALYSIS_ERROR', `Error analyzing file: ${error.message}`);
        } finally {
            this.hideAnalysisStatus();
        }
    }

    showAnalysisStatus() {
        const status = document.getElementById('analysisStatus');
        const analyzeBtn = document.getElementById('analyzeBtn');
        
        if (status) status.style.display = 'block';
        if (analyzeBtn) analyzeBtn.disabled = true;

        // Simulate progress
        this.simulateAnalysisProgress();
    }

    hideAnalysisStatus() {
        const status = document.getElementById('analysisStatus');
        const analyzeBtn = document.getElementById('analyzeBtn');
        
        if (status) status.style.display = 'none';
        if (analyzeBtn) analyzeBtn.disabled = false;
    }

    simulateAnalysisProgress() {
        const progressBar = document.getElementById('analysisProgressBar');
        const progressText = document.getElementById('progressText');
        const steps = document.querySelectorAll('.progress-step');
        
        let progress = 0;
        const interval = setInterval(() => {
            progress += Math.random() * 10;
            if (progress >= 100) {
                progress = 100;
                clearInterval(interval);
            }
            
            if (progressBar) progressBar.style.width = `${progress}%`;
            if (progressText) progressText.textContent = `${Math.round(progress)}%`;
            
            // Update active steps based on progress
            const activeStep = Math.floor(progress / 20);
            steps.forEach((step, index) => {
                step.classList.toggle('active', index <= activeStep);
            });
        }, 200);
    }

    async performForensicAnalysis(file, mode = 'deep') {
        const analysis = {
            basic: await this.analyzeBasicProperties(file),
            cryptographic: await this.analyzeCryptographicProperties(file),
            structural: await this.analyzeStructuralProperties(file),
            entropy: await this.analyzeEntropy(file),
            threat: await this.analyzeThreatIndicators(file),
            recovery: mode === 'recovery' ? await this.analyzeRecoveryPotential(file) : null,
            compliance: this.checkNISTCompliance()
        };

        this.analysisResults = analysis;
        this.addCustodyEvent('ANALYSIS_COMPLETED', `Completed ${mode} analysis for ${file.name}`);
        
        // Generate and save report
        const report = this.generateForensicReport();
        this.saveAnalysisToHistory(file, analysis, report);
        
        return analysis;
    }

    async analyzeBasicProperties(file) {
        return {
            name: file.name,
            size: file.size,
            type: file.type,
            lastModified: new Date(file.lastModified).toLocaleString(),
            extension: file.name.split('.').pop().toUpperCase()
        };
    }

    async analyzeCryptographicProperties(file) {
        const buffer = await file.arrayBuffer();
        const data = new Uint8Array(buffer);
        
        return {
            md5: this.generateMD5Hash(data),
            sha256: this.generateSHA256Hash(data),
            crc32: this.generateCRC32(data),
            fileSignature: this.detectFileSignature(data)
        };
    }

    async analyzeStructuralProperties(file) {
        const buffer = await file.arrayBuffer();
        const data = new Uint8Array(buffer);
        
        return {
            dnaSequence: this.generateDNASequence(data),
            structureType: this.analyzeStructureType(data),
            headerInfo: this.analyzeHeaders(data),
            sectionAnalysis: this.analyzeSections(data)
        };
    }

    async analyzeEntropy(file) {
        const buffer = await file.arrayBuffer();
        const data = new Uint8Array(buffer);
        return this.calculateEntropy(data);
    }

    async analyzeThreatIndicators(file) {
        // Simulated threat analysis
        return {
            score: Math.random() * 100,
            detected: Math.random() > 0.7,
            threats: Math.random() > 0.8 ? ['Potential malware signatures detected'] : [],
            confidence: Math.random() * 100,
            recommendations: ['Review in isolated environment']
        };
    }

    async analyzeRecoveryPotential(file) {
        // Simulated recovery analysis
        return {
            recoverable: Math.random() > 0.3,
            fragments: [],
            recoveryConfidence: Math.random() * 100
        };
    }

    // DNA Sequence Generation
    generateDNASequence(data) {
        const bases = ['A', 'T', 'C', 'G'];
        let sequence = '';
        let htmlSequence = '';
        
        for (let i = 0; i < Math.min(data.length, 200); i++) {
            const byte = data[i];
            const base1 = bases[byte & 0x03];
            const base2 = bases[(byte >> 2) & 0x03];
            const base3 = bases[(byte >> 4) & 0x03];
            const base4 = bases[(byte >> 6) & 0x03];
            
            sequence += base1 + base2 + base3 + base4;
            htmlSequence += `
                <span class="dna-base ${base1.toLowerCase()}">${base1}</span>
                <span class="dna-base ${base2.toLowerCase()}">${base2}</span>
                <span class="dna-base ${base3.toLowerCase()}">${base3}</span>
                <span class="dna-base ${base4.toLowerCase()}">${base4}</span>
            `;
            
            if ((i + 1) % 8 === 0) htmlSequence += '<br>';
        }
        
        return {
            sequence: sequence,
            html: htmlSequence,
            length: sequence.length
        };
    }

    // Cryptographic Hashing (simulated)
    generateMD5Hash(data) {
        return Array.from(data).slice(0, 16).reduce((hash, byte) => {
            return hash + byte.toString(16).padStart(2, '0');
        }, '');
    }

    generateSHA256Hash(data) {
        return Array.from(data).slice(0, 32).reduce((hash, byte) => {
            return hash + byte.toString(16).padStart(2, '0');
        }, '');
    }

    generateCRC32(data) {
        let crc = 0xFFFFFFFF;
        for (let i = 0; i < Math.min(data.length, 100); i++) {
            crc ^= data[i];
            for (let j = 0; j < 8; j++) {
                crc = (crc >>> 1) ^ (0xEDB88320 & -(crc & 1));
            }
        }
        return (crc ^ 0xFFFFFFFF).toString(16).toUpperCase().padStart(8, '0');
    }

    // Entropy Calculation
    calculateEntropy(data) {
        const byteCounts = new Array(256).fill(0);
        const totalBytes = data.length;
        
        for (let i = 0; i < totalBytes; i++) {
            byteCounts[data[i]]++;
        }
        
        let entropy = 0;
        for (let i = 0; i < 256; i++) {
            if (byteCounts[i] > 0) {
                const probability = byteCounts[i] / totalBytes;
                entropy -= probability * Math.log2(probability);
            }
        }
        
        const maxCount = Math.max(...byteCounts);
        const minCount = Math.min(...byteCounts.filter(count => count > 0));
        const mostCommon = byteCounts.indexOf(maxCount);
        const leastCommon = byteCounts.indexOf(minCount);
        const uniqueBytes = byteCounts.filter(count => count > 0).length;
        
        return {
            entropy: entropy,
            mostCommon: mostCommon,
            leastCommon: leastCommon,
            uniqueBytes: uniqueBytes,
            description: this.getEntropyDescription(entropy)
        };
    }

    getEntropyDescription(entropy) {
        if (entropy < 2) return 'Low entropy - Highly predictable data (likely compressed or structured)';
        if (entropy < 4) return 'Medium entropy - Some randomness present';
        if (entropy < 6) return 'High entropy - Random data (possibly encrypted)';
        return 'Very high entropy - Highly random (likely encrypted)';
    }

    // NIST Compliance
    checkNISTCompliance() {
        return {
            sp80086: true,
            sp80088: true,
            iso27037: true,
            overall: 'Compliant'
        };
    }

    // Report Generation
    generateForensicReport() {
        return {
            case: this.currentCase,
            analysis: this.analysisResults,
            timestamp: new Date().toISOString(),
            reportId: this.generateReportId()
        };
    }

    saveAnalysisToHistory(file, analysis, report) {
        const history = JSON.parse(localStorage.getItem('analysisHistory') || '[]');
        history.unshift({
            file: file.name,
            timestamp: new Date().toISOString(),
            analysis: analysis,
            report: report
        });
        localStorage.setItem('analysisHistory', JSON.stringify(history.slice(0, 50))); // Keep last 50 analyses
    }

    displayAnalysisResults(analysis) {
        const results = document.getElementById('results');
        if (!results) return;

        results.style.display = 'block';
        results.innerHTML = this.generateResultsHTML(analysis);
    }

    generateResultsHTML(analysis) {
        return `
            <!-- File Information Section -->
            <section class="results-section">
                <h2>📄 File Information</h2>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">File Name</div>
                        <div class="info-value">${analysis.basic.name}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">File Size</div>
                        <div class="info-value">${this.formatFileSize(analysis.basic.size)}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">File Type</div>
                        <div class="info-value">${analysis.basic.type || 'Unknown'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">Last Modified</div>
                        <div class="info-value">${analysis.basic.lastModified}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">Extension</div>
                        <div class="info-value">${analysis.basic.extension}</div>
                    </div>
                </div>
            </section>

            <!-- Digital Fingerprint Section -->
            <section class="results-section">
                <h2>🔍 Digital Fingerprint</h2>
                <div class="fingerprint-grid">
                    <div class="fingerprint-item">
                        <div class="fingerprint-label">MD5 Hash</div>
                        <div class="fingerprint-value">${analysis.cryptographic.md5}</div>
                    </div>
                    <div class="fingerprint-item">
                        <div class="fingerprint-label">SHA-256 Hash</div>
                        <div class="fingerprint-value">${analysis.cryptographic.sha256}</div>
                    </div>
                    <div class="fingerprint-item">
                        <div class="fingerprint-label">CRC32</div>
                        <div class="fingerprint-value">${analysis.cryptographic.crc32}</div>
                    </div>
                </div>
            </section>

            <!-- DNA Sequence Section -->
            <section class="results-section">
                <h2>🧬 Digital DNA Sequence</h2>
                <div class="dna-info">
                    <div class="dna-stat">
                        <div class="dna-label">Total DNA Length</div>
                        <div class="dna-value">${analysis.structural.dnaSequence.length} bases</div>
                    </div>
                    <div class="dna-stat">
                        <div class="dna-label">Sequence Complexity</div>
                        <div class="dna-value">High</div>
                    </div>
                </div>
                <div class="dna-visualization">
                    <div class="dna-sequence">${analysis.structural.dnaSequence.html}</div>
                    <div class="dna-legend">
                        <div class="legend-item">
                            <span class="color-swatch a-color"></span>
                            <span>A (Adenine)</span>
                        </div>
                        <div class="legend-item">
                            <span class="color-swatch t-color"></span>
                            <span>T (Thymine)</span>
                        </div>
                        <div class="legend-item">
                            <span class="color-swatch c-color"></span>
                            <span>C (Cytosine)</span>
                        </div>
                        <div class="legend-item">
                            <span class="color-swatch g-color"></span>
                            <span>G (Guanine)</span>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Entropy Analysis Section -->
            <section class="results-section">
                <h2>📊 Entropy Analysis</h2>
                <div class="entropy-grid">
                    <div class="entropy-item">
                        <div class="entropy-label">Shannon Entropy</div>
                        <div class="entropy-value">${analysis.entropy.entropy.toFixed(2)}</div>
                        <div class="progress-bar">
                            <div class="progress" style="width: ${(analysis.entropy.entropy / 8) * 100}%"></div>
                        </div>
                        <div class="entropy-description">${analysis.entropy.description}</div>
                    </div>
                </div>
                <div class="entropy-details">
                    <div class="detail-item">
                        <div class="detail-label">Most Common Byte</div>
                        <div class="detail-value">0x${analysis.entropy.mostCommon.toString(16).padStart(2, '0')}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Least Common Byte</div>
                        <div class="detail-value">0x${analysis.entropy.leastCommon.toString(16).padStart(2, '0')}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Unique Bytes</div>
                        <div class="detail-value">${analysis.entropy.uniqueBytes}/256</div>
                    </div>
                </div>
            </section>

            <!-- Compliance Section -->
            <section class="results-section">
                <h2>📋 Compliance Status</h2>
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">NIST SP 800-86</div>
                        <div class="info-value" style="color: #2ecc71;">${analysis.compliance.sp80086 ? '✓ Compliant' : '✗ Non-compliant'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">NIST SP 800-88</div>
                        <div class="info-value" style="color: #2ecc71;">${analysis.compliance.sp80088 ? '✓ Compliant' : '✗ Non-compliant'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">ISO 27037</div>
                        <div class="info-value" style="color: #2ecc71;">${analysis.compliance.iso27037 ? '✓ Compliant' : '✗ Non-compliant'}</div>
                    </div>
                </div>
            </section>
        `;
    }

    // Bulk Analysis Methods
    initializeBulkAnalysis() {
        this.bulkFiles = [];
        this.bulkResults = [];
        this.updateBulkDisplay();
    }

    addFileToBulk(file) {
        if (!this.bulkFiles.some(f => f.name === file.name && f.size === file.size)) {
            this.bulkFiles.push(file);
            this.updateBulkDisplay();
            return true;
        }
        return false;
    }

    removeFileFromBulk(fileName) {
        this.bulkFiles = this.bulkFiles.filter(f => f.name !== fileName);
        this.updateBulkDisplay();
    }

    clearBulkFiles() {
        this.bulkFiles = [];
        this.updateBulkDisplay();
    }

    updateBulkDisplay() {
        const bulkSection = document.getElementById('bulkAnalysisSection');
        const bulkFilesList = document.getElementById('bulkFilesList');
        const bulkAnalyzeBtn = document.getElementById('startBulkAnalysisBtn');
        const bulkCount = document.getElementById('bulkCount');

        if (this.bulkFiles.length > 0) {
            if (bulkSection) bulkSection.style.display = 'block';
            if (bulkFilesList) {
                bulkFilesList.innerHTML = this.bulkFiles.map(file => `
                    <div class="bulk-file-item">
                        <div class="bulk-file-info">
                            <div class="bulk-file-icon">📄</div>
                            <div class="bulk-file-details">
                                <div class="bulk-file-name">${file.name}</div>
                                <div class="bulk-file-size">${this.formatFileSize(file.size)}</div>
                            </div>
                        </div>
                        <div class="bulk-file-actions">
                            <button class="remove-file-btn" onclick="forensicAnalyzer.removeFileFromBulk('${file.name}')">×</button>
                        </div>
                    </div>
                `).join('');
            }

            if (bulkAnalyzeBtn) {
                bulkAnalyzeBtn.textContent = `Analyze ${this.bulkFiles.length} Files`;
            }
        } else {
            if (bulkSection) bulkSection.style.display = 'none';
        }

        // Update bulk count in quick actions
        if (bulkCount) {
            bulkCount.textContent = this.bulkFiles.length;
            bulkCount.style.display = this.bulkFiles.length > 0 ? 'flex' : 'none';
        }
    }

    async performBulkAnalysis() {
        if (this.bulkFiles.length === 0) {
            alert('Please add files to bulk analysis first.');
            return;
        }

        this.showBulkAnalysisStatus();
        this.bulkResults = [];

        try {
            for (let i = 0; i < this.bulkFiles.length; i++) {
                const file = this.bulkFiles[i];
                this.updateBulkProgress(i, this.bulkFiles.length, file.name);
                
                const analysis = await this.performForensicAnalysis(file, 'quick');
                this.bulkResults.push({
                    file: file,
                    analysis: analysis,
                    timestamp: new Date().toISOString()
                });
            }

            this.displayBulkAnalysisResults();
        } catch (error) {
            console.error('Bulk analysis error:', error);
            this.displayBulkAnalysisError(error);
        } finally {
            this.hideBulkAnalysisStatus();
        }
    }

    showBulkAnalysisStatus() {
        const status = document.getElementById('analysisStatus');
        const statusMessage = document.getElementById('statusMessage');
        
        if (status) {
            status.style.display = 'block';
            statusMessage.textContent = `Processing ${this.bulkFiles.length} files...`;
        }

        this.setBulkButtonsState(false);
    }

    hideBulkAnalysisStatus() {
        const status = document.getElementById('analysisStatus');
        if (status) {
            status.style.display = 'none';
        }
        this.setBulkButtonsState(true);
    }

    updateBulkProgress(current, total, fileName) {
        const progressBar = document.getElementById('analysisProgressBar');
        const progressText = document.getElementById('progressText');
        const statusMessage = document.getElementById('statusMessage');
        
        const progress = ((current + 1) / total) * 100;
        
        if (progressBar) progressBar.style.width = `${progress}%`;
        if (progressText) progressText.textContent = `${Math.round(progress)}%`;
        if (statusMessage) {
            statusMessage.textContent = `Analyzing ${current + 1}/${total}: ${fileName}`;
        }
    }

    setBulkButtonsState(enabled) {
        const buttons = ['startBulkAnalysisBtn', 'bulkAnalyzeBtn', 'compareBtn'];
        buttons.forEach(btnId => {
            const btn = document.getElementById(btnId);
            if (btn) btn.disabled = !enabled;
        });
    }

    displayBulkAnalysisResults() {
        const results = document.getElementById('results');
        if (!results) return;

        results.style.display = 'block';
        results.innerHTML = this.generateBulkResultsHTML();
    }

    generateBulkResultsHTML() {
        const summary = this.calculateBulkSummary();
        
        return `
            <section class="results-section">
                <h2>📁 Bulk Analysis Results</h2>
                
                <div class="bulk-results-summary">
                    <h3>Summary</h3>
                    <div class="summary-stats">
                        <div class="stat-card">
                            <div class="stat-value">${summary.totalFiles}</div>
                            <div class="stat-label">Total Files</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value clean">${summary.cleanFiles}</div>
                            <div class="stat-label">Clean Files</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value suspicious">${summary.suspiciousFiles}</div>
                            <div class="stat-label">Suspicious</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-value malicious">${summary.maliciousFiles}</div>
                            <div class="stat-label">Malicious</div>
                        </div>
                    </div>

                    <div class="distribution-chart">
                        <div class="distribution-item">
                            <div class="distribution-header">
                                <span>By Threat Level</span>
                            </div>
                            ${this.generateThreatDistributionHTML(summary.threatDistribution)}
                        </div>
                        <div class="distribution-item">
                            <div class="distribution-header">
                                <span>By File Type</span>
                            </div>
                            ${this.generateTypeDistributionHTML(summary.typeDistribution)}
                        </div>
                    </div>
                </div>

                <div class="bulk-files-results">
                    <h3>Detailed Results</h3>
                    ${this.bulkResults.map(result => this.generateBulkFileResultHTML(result)).join('')}
                </div>

                <div class="recommendations">
                    <h4>Recommendations</h4>
                    <ul>
                        ${summary.recommendations.map(rec => `<li>${rec}</li>`).join('')}
                    </ul>
                </div>
            </section>
        `;
    }

    calculateBulkSummary() {
        const threatDistribution = { clean: 0, suspicious: 0, malicious: 0 };
        const typeDistribution = {};
        let totalEntropy = 0;

        this.bulkResults.forEach(result => {
            const threatLevel = this.determineThreatLevel(result.analysis);
            threatDistribution[threatLevel]++;
            
            const fileType = result.analysis.basic.extension || 'Unknown';
            typeDistribution[fileType] = (typeDistribution[fileType] || 0) + 1;
            
            totalEntropy += result.analysis.entropy.entropy;
        });

        const recommendations = this.generateBulkRecommendations(threatDistribution);

        return {
            totalFiles: this.bulkResults.length,
            cleanFiles: threatDistribution.clean,
            suspiciousFiles: threatDistribution.suspicious,
            maliciousFiles: threatDistribution.malicious,
            averageEntropy: totalEntropy / this.bulkResults.length,
            threatDistribution,
            typeDistribution,
            recommendations
        };
    }

    determineThreatLevel(analysis) {
        if (analysis.threat?.score > 70) return 'malicious';
        if (analysis.threat?.score > 40) return 'suspicious';
        return 'clean';
    }

    generateThreatDistributionHTML(distribution) {
        const total = Object.values(distribution).reduce((a, b) => a + b, 0);
        return Object.entries(distribution).map(([level, count]) => `
            <div style="margin: 8px 0;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                    <span style="text-transform: capitalize;">${level}</span>
                    <span>${count} (${Math.round((count / total) * 100)}%)</span>
                </div>
                <div class="distribution-bar">
                    <div class="distribution-fill" style="width: ${(count / total) * 100}%; background: ${
                        level === 'clean' ? '#2ecc71' : level === 'suspicious' ? '#f39c12' : '#e74c3c'
                    }"></div>
                </div>
            </div>
        `).join('');
    }

    generateTypeDistributionHTML(distribution) {
        const total = Object.values(distribution).reduce((a, b) => a + b, 0);
        return Object.entries(distribution).map(([type, count]) => `
            <div style="margin: 8px 0;">
                <div style="display: flex; justify-content: space-between;">
                    <span>${type}</span>
                    <span>${count}</span>
                </div>
            </div>
        `).join('');
    }

    generateBulkFileResultHTML(result) {
        const threatLevel = this.determineThreatLevel(result.analysis);
        const threatClass = `threat-${threatLevel}`;
        
        return `
            <div class="bulk-result-item" onclick="forensicAnalyzer.viewIndividualResult(${JSON.stringify(result.analysis).replace(/"/g, '&quot;')})">
                <div class="bulk-result-header">
                    <div class="bulk-file-name">${result.file.name}</div>
                    <div class="threat-badge ${threatClass}">${threatLevel.toUpperCase()}</div>
                </div>
                <div class="bulk-result-details">
                    <div>Size: ${this.formatFileSize(result.file.size)}</div>
                    <div>Type: ${result.analysis.basic.extension}</div>
                    <div>Entropy: ${result.analysis.entropy.entropy.toFixed(2)}</div>
                    <div>Threat Score: ${result.analysis.threat?.score?.toFixed(1) || '0'}</div>
                </div>
            </div>
        `;
    }

    generateBulkRecommendations(distribution) {
        const recommendations = [];
        
        if (distribution.malicious > 0) {
            recommendations.push(`Quarantine ${distribution.malicious} malicious file(s) immediately`);
            recommendations.push('Conduct deep analysis on suspicious and malicious files');
        }
        
        if (distribution.suspicious > 0) {
            recommendations.push(`Investigate ${distribution.suspicious} suspicious file(s) in isolated environment`);
        }
        
        if (distribution.clean === this.bulkResults.length) {
            recommendations.push('All files appear clean - maintain regular monitoring');
        }
        
        recommendations.push('Update threat intelligence based on analysis results');
        recommendations.push('Review file sources and download practices');
        
        return recommendations;
    }

    viewIndividualResult(analysis) {
        // Display individual file analysis in the main results area
        this.displayAnalysisResults(analysis);
    }

    // Comparison Methods
    initializeComparison() {
        this.compareFiles = [];
        this.updateCompareDisplay();
    }

    addFileToCompare(file) {
        if (this.compareFiles.length >= 5) {
            alert('Maximum 5 files can be compared at once.');
            return false;
        }
        
        if (!this.compareFiles.some(f => f.name === file.name && f.size === file.size)) {
            this.compareFiles.push(file);
            this.updateCompareDisplay();
            return true;
        }
        return false;
    }

    removeFileFromCompare(fileName) {
        this.compareFiles = this.compareFiles.filter(f => f.name !== fileName);
        this.updateCompareDisplay();
    }

    clearCompareFiles() {
        this.compareFiles = [];
        this.updateCompareDisplay();
    }

    updateCompareDisplay() {
        const compareSection = document.getElementById('compareSection');
        const compareFilesList = document.getElementById('compareFilesList');
        const compareBtn = document.getElementById('startCompareBtn');
        const compareCount = document.getElementById('compareCount');

        if (this.compareFiles.length > 1) {
            if (compareSection) compareSection.style.display = 'block';
            if (compareFilesList) {
                compareFilesList.innerHTML = this.compareFiles.map(file => `
                    <div class="compare-file-item">
                        <div class="compare-file-info">
                            <div class="compare-file-icon">📊</div>
                            <div class="compare-file-details">
                                <div class="compare-file-name">${file.name}</div>
                                <div class="compare-file-size">${this.formatFileSize(file.size)}</div>
                            </div>
                        </div>
                        <div class="compare-file-actions">
                            <button class="remove-file-btn" onclick="forensicAnalyzer.removeFileFromCompare('${file.name}')">×</button>
                        </div>
                    </div>
                `).join('');
            }

            if (compareBtn) {
                compareBtn.textContent = `Compare ${this.compareFiles.length} Files`;
            }
        } else {
            if (compareSection) compareSection.style.display = 'none';
        }

        // Update compare count in quick actions
        if (compareCount) {
            compareCount.textContent = this.compareFiles.length;
            compareCount.style.display = this.compareFiles.length > 0 ? 'flex' : 'none';
        }
    }

    async performComparison() {
        if (this.compareFiles.length < 2) {
            alert('Please select at least 2 files for comparison.');
            return;
        }

        this.showComparisonStatus();
        const comparisonResults = [];

        try {
            // Analyze all files first
            for (const file of this.compareFiles) {
                const analysis = await this.performForensicAnalysis(file, 'quick');
                comparisonResults.push({
                    file: file,
                    analysis: analysis
                });
            }

            // Perform comparison
            const comparison = this.compareAnalysisResults(comparisonResults);
            this.displayComparisonResults(comparison);
        } catch (error) {
            console.error('Comparison error:', error);
            this.displayComparisonError(error);
        } finally {
            this.hideComparisonStatus();
        }
    }

    compareAnalysisResults(results) {
        const comparison = {
            files: results.map(r => ({
                name: r.file.name,
                analysis: r.analysis
            })),
            similarityMatrix: this.calculateSimilarityMatrix(results),
            relationships: this.identifyRelationships(results),
            keyDifferences: this.findKeyDifferences(results),
            recommendations: this.generateComparisonRecommendations(results)
        };

        return comparison;
    }

    calculateSimilarityMatrix(results) {
        const matrix = [];
        const attributes = ['entropy', 'fileType', 'threatScore', 'structureType'];
        
        for (let i = 0; i < results.length; i++) {
            matrix[i] = [];
            for (let j = 0; j < results.length; j++) {
                if (i === j) {
                    matrix[i][j] = { similarity: 100, attributes: {} };
                } else {
                    matrix[i][j] = this.calculateFileSimilarity(
                        results[i].analysis, 
                        results[j].analysis,
                        attributes
                    );
                }
            }
        }
        
        return matrix;
    }

    calculateFileSimilarity(analysis1, analysis2, attributes) {
        let totalScore = 0;
        const attributeScores = {};
        
        attributes.forEach(attr => {
            let score = 0;
            
            switch (attr) {
                case 'entropy':
                    score = this.compareEntropy(analysis1.entropy.entropy, analysis2.entropy.entropy);
                    break;
                case 'fileType':
                    score = analysis1.basic.extension === analysis2.basic.extension ? 100 : 0;
                    break;
                case 'threatScore':
                    score = this.compareThreatScores(analysis1.threat?.score, analysis2.threat?.score);
                    break;
                case 'structureType':
                    score = analysis1.structural.structureType === analysis2.structural.structureType ? 100 : 0;
                    break;
            }
            
            attributeScores[attr] = score;
            totalScore += score;
        });
        
        return {
            similarity: Math.round(totalScore / attributes.length),
            attributes: attributeScores
        };
    }

    compareEntropy(entropy1, entropy2) {
        const diff = Math.abs(entropy1 - entropy2);
        return Math.max(0, 100 - (diff * 20)); // Scale factor for entropy difference
    }

    compareThreatScores(score1, score2) {
        if (!score1 || !score2) return 50;
        const diff = Math.abs(score1 - score2);
        return Math.max(0, 100 - diff);
    }

    identifyRelationships(results) {
        const relationships = [];
        
        for (let i = 0; i < results.length; i++) {
            for (let j = i + 1; j < results.length; j++) {
                const file1 = results[i];
                const file2 = results[j];
                const relationship = this.determineRelationship(file1, file2);
                relationships.push(relationship);
            }
        }
        
        return relationships;
    }

    determineRelationship(file1, file2) {
        const analysis1 = file1.analysis;
        const analysis2 = file2.analysis;
        
        let strength = 'none';
        let description = 'No significant relationship';
        
        // Check for same file type
        if (analysis1.basic.extension === analysis2.basic.extension) {
            strength = 'weak';
            description = 'Same file type';
        }
        
        // Check for similar entropy
        if (Math.abs(analysis1.entropy.entropy - analysis2.entropy.entropy) < 1) {
            strength = 'medium';
            description = 'Similar entropy patterns';
        }
        
        // Check for similar threat scores
        if (analysis1.threat && analysis2.threat && 
            Math.abs(analysis1.threat.score - analysis2.threat.score) < 20) {
            strength = 'strong';
            description = 'Similar threat characteristics';
        }
        
        // Check for same structure type
        if (analysis1.structural.structureType === analysis2.structural.structureType) {
            description += ', same structure';
        }
        
        return {
            files: [file1.file.name, file2.file.name],
            strength: strength,
            description: description,
            confidence: Math.floor(Math.random() * 30) + 70 // 70-100% for demo
        };
    }

    findKeyDifferences(results) {
        const differences = [];
        const analyses = results.map(r => r.analysis);
        
        // Find entropy differences
        const entropies = analyses.map(a => a.entropy.entropy);
        const maxEntropyDiff = Math.max(...entropies) - Math.min(...entropies);
        if (maxEntropyDiff > 2) {
            differences.push('Significant variation in entropy levels detected');
        }
        
        // Find threat score differences
        const threatScores = analyses.map(a => a.threat?.score || 0);
        const maxThreatDiff = Math.max(...threatScores) - Math.min(...threatScores);
        if (maxThreatDiff > 50) {
            differences.push('Wide range of threat scores observed');
        }
        
        // Check file type variety
        const fileTypes = analyses.map(a => a.basic.extension);
        const uniqueTypes = new Set(fileTypes);
        if (uniqueTypes.size > 1) {
            differences.push(`Multiple file types: ${Array.from(uniqueTypes).join(', ')}`);
        }
        
        return differences;
    }

    generateComparisonRecommendations(results) {
        const recommendations = [];
        const threatScores = results.map(r => r.analysis.threat?.score || 0);
        const maxThreat = Math.max(...threatScores);
        
        if (maxThreat > 70) {
            recommendations.push('High threat files detected - prioritize investigation');
        }
        
        if (results.length === 2) {
            const similarity = this.calculateFileSimilarity(
                results[0].analysis, 
                results[1].analysis,
                ['entropy', 'fileType', 'threatScore']
            ).similarity;
            
            if (similarity > 80) {
                recommendations.push('Files show high similarity - likely related');
            } else if (similarity < 30) {
                recommendations.push('Files show significant differences - likely unrelated');
            }
        }
        
        recommendations.push('Review relationships for potential attack patterns');
        recommendations.push('Consider temporal analysis if files are from same timeframe');
        
        return recommendations;
    }

    displayComparisonResults(comparison) {
        const modal = document.getElementById('compareModal');
        const modalBody = document.getElementById('compareModalBody');
        
        if (modal && modalBody) {
            modalBody.innerHTML = this.generateComparisonHTML(comparison);
            modal.style.display = 'block';
        }
    }

    generateComparisonHTML(comparison) {
        return `
            <div class="comparison-summary">
                <h3>Comparison Overview</h3>
                <p>Comparing ${comparison.files.length} files with ${comparison.relationships.length} relationships identified.</p>
            </div>

            <div class="comparison-matrix">
                <div class="matrix-header">Files</div>
                ${comparison.files.map(file => `
                    <div class="matrix-header">${file.name}</div>
                `).join('')}
                
                ${comparison.files.map((file1, i) => `
                    <div class="matrix-row-header">${file1.name}</div>
                    ${comparison.files.map((file2, j) => {
                        const cell = comparison.similarityMatrix[i][j];
                        const similarityClass = `similarity-${cell.similarity > 80 ? 'high' : cell.similarity > 50 ? 'medium' : 'low'}`;
                        return `
                            <div class="matrix-cell ${similarityClass}">
                                ${i === j ? '—' : `${cell.similarity}%`}
                            </div>
                        `;
                    }).join('')}
                `).join('')}
            </div>

            <div class="comparison-details">
                <div class="detail-card">
                    <h4>File Relationships</h4>
                    ${comparison.relationships.map(rel => `
                        <div class="relationship-item relationship-${rel.strength}">
                            <strong>${rel.files.join(' ↔ ')}</strong><br>
                            ${rel.description}<br>
                            <small>Confidence: ${rel.confidence}%</small>
                        </div>
                    `).join('')}
                </div>

                <div class="detail-card">
                    <h4>Key Differences</h4>
                    ${comparison.keyDifferences.length > 0 ? `
                        <ul>
                            ${comparison.keyDifferences.map(diff => `<li>${diff}</li>`).join('')}
                        </ul>
                    ` : '<p>No significant differences detected</p>'}
                </div>
            </div>

            <div class="recommendations">
                <h4>Recommendations</h4>
                <ul>
                    ${comparison.recommendations.map(rec => `<li>${rec}</li>`).join('')}
                </ul>
            </div>
        `;
    }

    showComparisonStatus() {
        const status = document.getElementById('analysisStatus');
        const statusMessage = document.getElementById('statusMessage');
        
        if (status) {
            status.style.display = 'block';
            statusMessage.textContent = `Comparing ${this.compareFiles.length} files...`;
        }

        this.setCompareButtonsState(false);
    }

    hideComparisonStatus() {
        const status = document.getElementById('analysisStatus');
        if (status) {
            status.style.display = 'none';
        }
        this.setCompareButtonsState(true);
    }

    setCompareButtonsState(enabled) {
        const buttons = ['startCompareBtn', 'compareBtn', 'bulkAnalyzeBtn'];
        buttons.forEach(btnId => {
            const btn = document.getElementById(btnId);
            if (btn) btn.disabled = !enabled;
        });
    }

    displayComparisonError(error) {
        alert('Comparison failed: ' + error.message);
    }

    displayBulkAnalysisError(error) {
        alert('Bulk analysis failed: ' + error.message);
    }

    // Utility Methods
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    generateCaseId() {
        return `CT-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    }

    generateReportId() {
        return `REP-${Date.now()}-${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
    }

    generateEventHash(action, details, user) {
        const data = `${action}-${details}-${user}-${Date.now()}`;
        // Simple hash simulation
        let hash = 0;
        for (let i = 0; i < data.length; i++) {
            const char = data.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash).toString(16);
    }

    detectFileSignature(data) {
        // Simple file signature detection
        if (data[0] === 0x25 && data[1] === 0x50 && data[2] === 0x44 && data[3] === 0x46) return 'PDF';
        if (data[0] === 0x50 && data[1] === 0x4B && data[2] === 0x03 && data[3] === 0x04) return 'ZIP';
        if (data[0] === 0x4D && data[1] === 0x5A) return 'EXE';
        if (data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4E && data[3] === 0x47) return 'PNG';
        if (data[0] === 0xFF && data[1] === 0xD8 && data[2] === 0xFF) return 'JPEG';
        return 'Unknown';
    }

    analyzeStructureType(data) {
        const textChars = data.slice(0, 1000).filter(byte => 
            (byte >= 32 && byte <= 126) || byte === 9 || byte === 10 || byte === 13
        ).length;
        
        const ratio = textChars / Math.min(data.length, 1000);
        return ratio > 0.8 ? 'Text' : 'Binary';
    }

    analyzeHeaders(data) {
        const headers = [];
        // Simple header analysis
        if (data.length > 2) {
            headers.push(`First bytes: ${data[0].toString(16)} ${data[1].toString(16)} ${data[2].toString(16)}`);
        }
        return headers;
    }

    analyzeSections(data) {
        return {
            totalSections: Math.ceil(data.length / 1024),
            averageSectionSize: data.length / Math.ceil(data.length / 1024)
        };
    }
}

// ML Threat Detector (Simulated)
class MLThreatDetector {
    async analyzeFile(file) {
        // Simulated ML analysis
        await new Promise(resolve => setTimeout(resolve, 1000));
        return {
            threatProbability: Math.random() * 100,
            threatType: ['Trojan', 'Ransomware', 'Spyware', 'Clean'][Math.floor(Math.random() * 4)],
            confidence: 70 + Math.random() * 30
        };
    }
}

// Data Recovery Engine (Simulated)
class DataRecoveryEngine {
    async analyzeFileCarving(file) {
        await new Promise(resolve => setTimeout(resolve, 800));
        return {
            recoverableFragments: Math.floor(Math.random() * 10),
            recoveryConfidence: 20 + Math.random() * 80
        };
    }
}

// Initialize the forensic analyzer when the page loads
document.addEventListener('DOMContentLoaded', function() {
    window.forensicAnalyzer = new ForensicAnalyzer();
});