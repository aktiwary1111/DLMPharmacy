'use strict';
const fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..','frontend');
const checks=[
 ['Customers','Customers/Customers.js','data-filter','toggleColumns'],
 ['Employees','Employees/Employees.js','data-ph-filter','phColumns'],
 ['Doctors','Doctors/Doctors.js','data-ph-filter','phColumns'],
 ['Medicine Master','MedicineMaster.js','mm-filter-trigger','mmColumnsButton'],
 ['Suppliers','Suppliers/Suppliers.js','data-supplier-filter','toggleSupplierColumns'],
 ['Inventory','Inventory/Inventory.js','data-inventory-filter','inventoryColumnsButton'],
 ['Stock Alerts','StockAlerts/StockAlerts.js','data-alert-filter','alertColumnsButton'],
 ['Purchases','Purchases/Purchases.js','data-purchase-filter','purchaseColumnsButton']
];
for(const [name,file,filter,columns] of checks){const source=fs.readFileSync(path.join(root,file),'utf8');if(!source.includes(filter))throw Error(`${name}: missing column filter control (${filter})`);if(!source.includes(columns))throw Error(`${name}: missing column configuration (${columns})`);console.log(`PASS ${name}: per-column filter icons and configurable columns`)}
for(const [file,mirror] of [
 ['Inventory/Inventory.js','Inventory/Inventory.js'],['Inventory/Inventory.css','Inventory/Inventory.css'],
 ['Suppliers/Suppliers.js','Suppliers/Suppliers.js'],['Suppliers/Suppliers.css','Suppliers/Suppliers.css'],
 ['StockAlerts/StockAlerts.js','StockAlerts/StockAlerts.js'],['StockAlerts/StockAlerts.css','StockAlerts/StockAlerts.css'],
 ['Purchases/Purchases.js','Purchases/Purchases.js'],['Purchases/Purchases.css','Purchases/Purchases.css']
]){const a=fs.readFileSync(path.join(root,file)),b=fs.readFileSync(path.resolve(root,'..','backend','src','main','resources','static',mirror));if(!a.equals(b))throw Error(`Frontend/backend mismatch: ${file}`)}
console.log('PASS all changed frontend/backend static assets are byte-identical');
