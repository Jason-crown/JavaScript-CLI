#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import inquirer from 'inquirer';
import Handlebars from 'handlebars';
import { fileURLToPath } from 'url';

// Folder that contains this script, so templates are found no matter where the CLI is run from
const scriptDir = path.dirname(fileURLToPath(import.meta.url));

// Helper function to recursively read all files in a directory
function getAllFiles(dirPath, arrayOfFiles = []) {
  const files = fs.readdirSync(dirPath);

  files.forEach((file) => {
    const filePath = path.join(dirPath, file);
    if (fs.statSync(filePath).isDirectory()) {
      arrayOfFiles = getAllFiles(filePath, arrayOfFiles);
    } else {
      arrayOfFiles.push(filePath);
    }
  });

  return arrayOfFiles;
}

async function runCLI() {
  const args = process.argv.slice(2);
  const outputDir = path.join(process.cwd(), 'dist'); // Move this to the very top

  // 1. Check for the clean command first
  if (args[0] === 'clean') {
    if (fs.existsSync(outputDir)) {
      fs.rmSync(outputDir, { recursive: true, force: true });
      console.log(" Cleaned! The 'dist' directory has been completely removed.");
    } else {
      console.log(" No 'dist' folder found to clean.");
    }
    process.exit(0); 
  }

  console.log(" Starting Bulk Template Boilerplate Generator...\n");

  // 2. Gather user inputs
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'projectName',
      message: 'What is the name of your project?',
      default: 'My Custom App'
    },
    {
      type: 'input',
      name: 'authorName',
      message: 'Who is the author?',
      default: 'Developer'
    },
    {
      type: 'list',
      name: 'themeColor',
      message: 'Choose a background theme color:',
      choices: ['#282c34', '#1a1a1a', '#4a154b']
    },
    {
      type: 'confirm',
      name: 'includeAnalytics',
      message: 'Include the analytics script?',
      default: false
    }
  ]);

  // 3. Define paths: use a local 'templates' folder if one exists, otherwise the one bundled with the CLI
  const localTemplateDir = path.join(process.cwd(), 'templates');
  const templateDir = fs.existsSync(localTemplateDir)
    ? localTemplateDir
    : path.join(scriptDir, 'templates');

  if (!fs.existsSync(templateDir)) {
    console.error(` Error: 'templates' folder not found at ${templateDir}`);
    process.exit(1);
  }

  // Step 3: Get all template files
  const allTemplateFiles = getAllFiles(templateDir);

  console.log(`\nProcessing ${allTemplateFiles.length} files...`);

  // Step 4: Loop through and process each file
  allTemplateFiles.forEach((templatePath) => {
    // Determine the relative path inside the template directory
    const relativePath = path.relative(templateDir, templatePath);
    
    // Determine where the new file should be saved
    let outputPath = path.join(outputDir, relativePath);

    // If it's a Handlebars file, process it and strip the '.hbs' extension
    if (templatePath.endsWith('.hbs')) {
      const fileContent = fs.readFileSync(templatePath, 'utf8');
      const template = Handlebars.compile(fileContent);
      const customizedContent = template(answers);

      outputPath = outputPath.slice(0, -'.hbs'.length); // e.g., index.html.hbs -> index.html

      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.writeFileSync(outputPath, customizedContent, 'utf8');
      console.log(` Generated: ${path.relative(outputDir, outputPath)}`);
    } else {
      // If it's a regular file (like raw CSS or images), copy the bytes directly so binary files stay intact
      fs.mkdirSync(path.dirname(outputPath), { recursive: true });
      fs.copyFileSync(templatePath, outputPath);
      console.log(`  Copied: ${path.relative(outputDir, outputPath)}`);
    }
  });

  console.log(`\nSuccess! Your complete custom project has been saved to: ${outputDir}`);
}

runCLI().catch(err => console.error("An error occurred:", err));