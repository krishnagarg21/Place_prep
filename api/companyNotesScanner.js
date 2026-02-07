import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Correct path to "Company NOTES" relative to this file
// api/companyNotesScanner.js -> ../public/Company NOTES
const BASE_DIR = path.join(__dirname, '../public/Company NOTES');

export const getAllCompanies = () => {
    try {
        if (!fs.existsSync(BASE_DIR)) {
            return [];
        }
        return fs.readdirSync(BASE_DIR).filter(file => {
            return fs.statSync(path.join(BASE_DIR, file)).isDirectory();
        });
    } catch (error) {
        console.error('Error in getAllCompanies:', error);
        return [];
    }
};

export const getCompanyFiles = (companyName) => {
    try {
        const companyDir = path.join(BASE_DIR, companyName);
        if (!fs.existsSync(companyDir)) {
            return null;
        }
        return fs.readdirSync(companyDir).filter(file => {
            return fs.statSync(path.join(companyDir, file)).isFile();
        });
    } catch (error) {
        console.error(`Error in getCompanyFiles for ${companyName}:`, error);
        return [];
    }
};

export const searchFiles = (query) => {
    try {
        if (!query) return [];
        const results = [];
        const companies = getAllCompanies();

        companies.forEach(company => {
            const files = getCompanyFiles(company);
            if (files) {
                files.forEach(file => {
                    if (file.toLowerCase().includes(query.toLowerCase())) {
                        results.push({
                            company,
                            fileName: file,
                            path: `/api/company-notes/file/${company}?path=${encodeURIComponent(file)}`
                        });
                    }
                });
            }
        });
        return results;
    } catch (error) {
        console.error('Error in searchFiles:', error);
        return [];
    }
};

export const getFilePath = (companyName, fileName) => {
    return path.join(BASE_DIR, companyName, fileName);
};
