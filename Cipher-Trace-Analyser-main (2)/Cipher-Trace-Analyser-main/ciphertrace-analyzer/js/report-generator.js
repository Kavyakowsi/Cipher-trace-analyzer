// Forensic Report Generator
class ReportGenerator {
    constructor() {
        this.reportTemplates = this.initializeTemplates();
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        const exportReportBtn = document.getElementById('exportReportBtn');
        if (exportReportBtn) {
            exportReportBtn.addEventListener('click', () => this.generateReport());
        }

        this.loadReports();
    }

    loadReports() {
        const reportsGrid = document.getElementById('reportsGrid');
        const noReports = document.getElementById('noReports');
        
        if (!reportsGrid || !noReports) return;

        const reports = JSON.parse(localStorage.getItem('forensicReports') || '[]');
        
        if (reports.length === 0) {
            reportsGrid.style.display = 'none';
            noReports.style.display = 'block';
        } else {
            reportsGrid.style.display = 'grid';
            noReports.style.display = 'none';
            this.populateReportsGrid(reports);
        }
    }

    populateReportsGrid(reports) {
        const reportsGrid = document.getElementById('reportsGrid');
        if (!reportsGrid) return;

        reportsGrid.innerHTML = reports.map(report => `
            <div class="report-card" data-report-id="${report.id}">
                <div class="report-header">
                    <h3>${report.caseId}</h3>
                    <span class="report-status ${report.status}">${report.status}</span>
                </div>
                <div class="report-info">
                    <div class="report-date">Created: ${new Date(report.timestamp).toLocaleDateString()}</div>
                    <div class="report-analyst">Analyst: ${report.analyst}</div>
                    <div class="report-summary">${report.summary}</div>
                </div>
                <div class="report-actions">
                    <button class="btn btn-secondary btn-small" onclick="reportGenerator.viewReport('${report.id}')">View</button>
                    <button class="btn btn-primary btn-small" onclick="reportGenerator.exportReport('${report.id}')">Export PDF</button>
                    <button class="btn btn-secondary btn-small" onclick="reportGenerator.deleteReport('${report.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    }

    async generateReport() {
        const analysisResults = window.forensicAnalyzer?.analysisResults;
        const currentCase = window.forensicAnalyzer?.currentCase;

        if (!analysisResults || !currentCase) {
            alert('No analysis results available. Please complete an analysis first.');
            return;
        }

        try {
            const report = this.createReport(currentCase, analysisResults);
            this.saveReport(report);
            this.displayReportPreview(report);
        } catch (error) {
            console.error('Report generation error:', error);
            alert('Error generating report: ' + error.message);
        }
    }

    createReport(caseData, analysis) {
        const reportId = this.generateReportId();
        
        return {
            id: reportId,
            caseId: caseData.id,
            timestamp: new Date().toISOString(),
            analyst: caseData.analyst,
            status: 'completed',
            summary: this.generateExecutiveSummary(analysis),
            sections: {
                executiveSummary: this.generateExecutiveSummary(analysis),
                caseInformation: this.generateCaseInformation(caseData),
                analysisResults: this.generateAnalysisResults(analysis),
                findings: this.generateFindings(analysis),
                recommendations: this.generateRecommendations(analysis),
                compliance: this.generateComplianceSection(analysis),
                appendices: this.generateAppendices(analysis)
            },
            metadata: {
                version: '1.0',
                generator: 'CipherTrace Analyzer',
                standards: ['NIST SP 800-86', 'NIST SP 800-88', 'ISO 27037']
            }
        };
    }

    generateExecutiveSummary(analysis) {
        const threatLevel = analysis.threat?.score > 70 ? 'HIGH' : 
                           analysis.threat?.score > 40 ? 'MEDIUM' : 'LOW';
        
        return `
            Forensic analysis completed on ${new Date().toLocaleDateString()}. 
            The examination revealed ${analysis.threat?.detected ? 'potential security concerns' : 'no immediate threats'}.
            Overall threat level assessed as ${threatLevel}. 
            ${analysis.recovery?.recoverable ? 'Data recovery potential identified.' : 'Limited data recovery options.'}
        `.trim();
    }

    generateCaseInformation(caseData) {
        return {
            caseId: caseData.id,
            analyst: caseData.analyst,
            timestamp: caseData.timestamp,
            description: caseData.description,
            custodyChain: caseData.custodyChain
        };
    }

    generateAnalysisResults(analysis) {
        return {
            fileInformation: analysis.basic,
            cryptographicAnalysis: analysis.cryptographic,
            structuralAnalysis: analysis.structural,
            entropyAnalysis: analysis.entropy,
            threatAnalysis: analysis.threat,
            recoveryAnalysis: analysis.recovery
        };
    }

    generateFindings(analysis) {
        const findings = [];

        // Entropy findings
        if (analysis.entropy.entropy > 6) {
            findings.push('High entropy detected - possible encryption or compression');
        } else if (analysis.entropy.entropy < 2) {
            findings.push('Low entropy - structured or predictable data patterns');
        }

        // Threat findings
        if (analysis.threat?.detected) {
            findings.push(`Threat indicators detected with ${analysis.threat.confidence}% confidence`);
        }

        // Recovery findings
        if (analysis.recovery?.recoverable) {
            findings.push(`Data recovery possible with ${analysis.recovery.recoveryConfidence}% confidence`);
        }

        return findings.length > 0 ? findings : ['No significant findings detected'];
    }

    generateRecommendations(analysis) {
        const recommendations = [];

        if (analysis.threat?.score > 60) {
            recommendations.push('Isolate and quarantine the file for further investigation');
            recommendations.push('Conduct additional malware analysis in sandbox environment');
        }

        if (analysis.entropy.entropy > 6) {
            recommendations.push('Investigate potential encryption or obfuscation techniques');
        }

        if (analysis.recovery?.recoverable) {
            recommendations.push('Proceed with data recovery procedures');
            recommendations.push('Validate recovered data integrity');
        }

        recommendations.push('Maintain chain of custody documentation');
        recommendations.push('Update threat intelligence databases with findings');

        return recommendations;
    }

    generateComplianceSection(analysis) {
        return {
            nistSP80086: analysis.compliance?.sp80086 ? 'Compliant' : 'Non-compliant',
            nistSP80088: analysis.compliance?.sp80088 ? 'Compliant' : 'Non-compliant',
            iso27037: analysis.compliance?.iso27037 ? 'Compliant' : 'Non-compliant',
            overall: analysis.compliance?.overall || 'Compliant'
        };
    }

    generateAppendices(analysis) {
        return {
            dnaSequence: analysis.structural?.dnaSequence?.sequence?.substring(0, 500) + '...',
            cryptographicHashes: analysis.cryptographic,
            entropyDetails: analysis.entropy
        };
    }

    saveReport(report) {
        const reports = JSON.parse(localStorage.getItem('forensicReports') || '[]');
        reports.unshift(report);
        localStorage.setItem('forensicReports', JSON.stringify(reports.slice(0, 50))); // Keep last 50 reports
        this.loadReports(); // Refresh the display
    }

    viewReport(reportId) {
        const reports = JSON.parse(localStorage.getItem('forensicReports') || '[]');
        const report = reports.find(r => r.id === reportId);
        
        if (report) {
            this.displayReportPreview(report);
        } else {
            alert('Report not found');
        }
    }

    displayReportPreview(report) {
        // Create a modal or new page to display the full report
        const reportHTML = this.generateReportHTML(report);
        
        // For now, we'll open in a new window
        const reportWindow = window.open('', '_blank');
        reportWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Forensic Report - ${report.caseId}</title>
                <style>
                    body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
                    .header { border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
                    .section { margin-bottom: 30px; }
                    .section h2 { color: #2c3e50; border-bottom: 1px solid #ddd; padding-bottom: 10px; }
                    .finding { background: #f8f9fa; padding: 15px; margin: 10px 0; border-left: 4px solid #4a6ee0; }
                    .recommendation { background: #e8f5e8; padding: 15px; margin: 10px 0; border-left: 4px solid #2ecc71; }
                    table { width: 100%; border-collapse: collapse; margin: 10px 0; }
                    th, td { border: 1px solid #ddd; padding: 12px; text-align: left; }
                    th { background: #f8f9fa; }
                </style>
            </head>
            <body>
                ${reportHTML}
                <div style="text-align: center; margin-top: 40px;">
                    <button onclick="window.print()" style="padding: 10px 20px; background: #4a6ee0; color: white; border: none; border-radius: 5px; cursor: pointer;">Print Report</button>
                </div>
            </body>
            </html>
        `);
        reportWindow.document.close();
    }

    generateReportHTML(report) {
        return `
            <div class="header">
                <h1>Digital Forensic Analysis Report</h1>
                <p><strong>Case ID:</strong> ${report.caseId}</p>
                <p><strong>Analyst:</strong> ${report.analyst}</p>
                <p><strong>Date:</strong> ${new Date(report.timestamp).toLocaleString()}</p>
                <p><strong>Status:</strong> ${report.status}</p>
            </div>

            <div class="section">
                <h2>Executive Summary</h2>
                <p>${report.summary}</p>
            </div>

            <div class="section">
                <h2>Case Information</h2>
                <table>
                    <tr><th>Field</th><th>Value</th></tr>
                    <tr><td>Case ID</td><td>${report.sections.caseInformation.caseId}</td></tr>
                    <tr><td>Analyst</td><td>${report.sections.caseInformation.analyst}</td></tr>
                    <tr><td>Timestamp</td><td>${new Date(report.sections.caseInformation.timestamp).toLocaleString()}</td></tr>
                </table>
            </div>

            <div class="section">
                <h2>Key Findings</h2>
                ${report.sections.findings.map(finding => `
                    <div class="finding">${finding}</div>
                `).join('')}
            </div>

            <div class="section">
                <h2>Recommendations</h2>
                ${report.sections.recommendations.map(rec => `
                    <div class="recommendation">${rec}</div>
                `).join('')}
            </div>

            <div class="section">
                <h2>Compliance Status</h2>
                <table>
                    <tr><th>Standard</th><th>Status</th></tr>
                    <tr><td>NIST SP 800-86</td><td>${report.sections.compliance.nistSP80086}</td></tr>
                    <tr><td>NIST SP 800-88</td><td>${report.sections.compliance.nistSP80088}</td></tr>
                    <tr><td>ISO 27037</td><td>${report.sections.compliance.iso27037}</td></tr>
                </table>
            </div>

            <div class="section">
                <h2>Report Metadata</h2>
                <table>
                    <tr><th>Generator</th><td>${report.metadata.generator}</td></tr>
                    <tr><th>Version</th><td>${report.metadata.version}</td></tr>
                    <tr><th>Standards</th><td>${report.metadata.standards.join(', ')}</td></tr>
                </table>
            </div>
        `;
    }

    exportReport(reportId) {
        const reports = JSON.parse(localStorage.getItem('forensicReports') || '[]');
        const report = reports.find(r => r.id === reportId);
        
        if (!report) {
            alert('Report not found');
            return;
        }

        // In a real implementation, this would generate an actual PDF
        // For now, we'll create a downloadable HTML file
        const reportHTML = this.generateReportHTML(report);
        const blob = new Blob([reportHTML], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `forensic-report-${report.caseId}.html`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        alert('Report exported successfully');
    }

    deleteReport(reportId) {
        if (confirm('Are you sure you want to delete this report?')) {
            const reports = JSON.parse(localStorage.getItem('forensicReports') || '[]');
            const filteredReports = reports.filter(r => r.id !== reportId);
            localStorage.setItem('forensicReports', JSON.stringify(filteredReports));
            this.loadReports();
            alert('Report deleted successfully');
        }
    }

    generateReportId() {
        return `REP-${Date.now()}-${Math.random().toString(36).substr(2, 8).toUpperCase()}`;
    }

    initializeTemplates() {
        return {
            standard: {
                name: 'Standard Forensic Report',
                sections: ['executiveSummary', 'caseInformation', 'analysisResults', 'findings', 'recommendations']
            },
            comprehensive: {
                name: 'Comprehensive Report',
                sections: ['executiveSummary', 'caseInformation', 'analysisResults', 'findings', 'recommendations', 'compliance', 'appendices']
            },
            quick: {
                name: 'Quick Analysis Report',
                sections: ['executiveSummary', 'keyFindings', 'recommendations']
            }
        };
    }
}

// Initialize report generator
document.addEventListener('DOMContentLoaded', function() {
    window.reportGenerator = new ReportGenerator();
});