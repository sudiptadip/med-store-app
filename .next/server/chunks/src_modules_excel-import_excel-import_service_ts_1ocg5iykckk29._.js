module.exports=[35909,a=>{"use strict";var b=a.i(54799),c=a.i(73629),d=a.i(69846),e=a.i(53661),f=a.i(68221),g=a.i(20352),h=a.i(70916),i=a.i(6195),j=a.i(75271);a.s(["C",0,async function(a){let{ctx:b,uploadId:i}=a,j=await (0,c.o)(`SELECT [UploadId], [FileName], [ImportMode], [Status], [TotalRows], [ErrorCount], [SkippedCount], [SummaryJson]
     FROM [dbo].[MedicineExcelUploads]
     WHERE [UploadId] = @uploadId AND [StoreId] = @storeId`,[{name:"uploadId",type:d.sql.UniqueIdentifier,value:i},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId}]);if(!j)throw g.a.notFound("Excel upload batch not found in this store.");if("PREVIEW"!==j.Status)throw g.a.conflict(`Upload batch already processed (status: ${j.Status}).`);let k=a.duplicateStrategy??("REPLACE_STOCK"===j.ImportMode?"REPLACE_STOCK":"SKIP_EXISTING"),l=[];try{let a=JSON.parse(j.SummaryJson||"{}");l=Array.isArray(a.validRows)?a.validRows:[]}catch{throw g.a.badRequest("Staged preview data is invalid. Please re-upload.")}await (0,c.N)(`UPDATE [dbo].[MedicineExcelUploads]
     SET [Status] = N'PROCESSING', [ImportMode] = @mode, [StartedAt] = SYSUTCDATETIME()
     WHERE [UploadId] = @uploadId AND [StoreId] = @storeId`,[{name:"mode",type:d.sql.NVarChar(32),value:"REPLACE_STOCK"===k?"REPLACE_STOCK":"UPSERT"},{name:"uploadId",type:d.sql.UniqueIdentifier,value:i},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId}]);let m=0,n=0,o=0,p=0,q=new Map,r=new Map,s=new Map;try{"REPLACE_STOCK"===k&&await (0,c.P)(async a=>{await (0,c.N)(`UPDATE [dbo].[StoreMedicines]
           SET [Quantity] = 0, [IsAvailable] = 0, [UpdatedByUserId] = @actorId, [UpdatedAt] = SYSUTCDATETIME()
           WHERE [StoreId] = @storeId AND [IsActive] = 1`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId},{name:"actorId",type:d.sql.UniqueIdentifier,value:b.actor.userId}],a)});for(let a=0;a<l.length;a+=100){let e=l.slice(a,a+100);await (0,c.P)(async a=>{for(let g of e)try{let e=null;if(g.category){let h=(0,f.c)(g.category,100);if(h&&!(e=q.get(h)??null)){let f=await (0,c.o)(`SELECT TOP 1 [CategoryId]
                     FROM [dbo].[MedicineCategories]
                     WHERE [Slug] = @slug AND ([StoreId] = @storeId OR [StoreId] IS NULL)
                     ORDER BY CASE WHEN [StoreId] = @storeId THEN 0 ELSE 1 END`,[{name:"slug",type:d.sql.NVarChar(100),value:h},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId}],a);e=f?f.CategoryId:(await (0,c.o)(`INSERT INTO [dbo].[MedicineCategories] ([CategoryName], [Slug], [StoreId], [CreatedByUserId], [UpdatedByUserId])
                       OUTPUT INSERTED.[CategoryId]
                       VALUES (@name, @slug, @storeId, @actorId, @actorId)`,[{name:"name",type:d.sql.NVarChar(100),value:g.category.slice(0,100)},{name:"slug",type:d.sql.NVarChar(100),value:h},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId},{name:"actorId",type:d.sql.UniqueIdentifier,value:b.actor.userId}],a)).CategoryId,q.set(h,e)}}let h=null;if(g.manufacturer){let e=(0,f.c)(g.manufacturer,150);if(e&&!(h=r.get(e)??null)){let f=await (0,c.o)(`SELECT TOP 1 [CompanyId]
                     FROM [dbo].[MedicineCompanies]
                     WHERE [Slug] = @slug AND ([StoreId] = @storeId OR [StoreId] IS NULL)
                     ORDER BY CASE WHEN [StoreId] = @storeId THEN 0 ELSE 1 END`,[{name:"slug",type:d.sql.NVarChar(150),value:e},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId}],a);h=f?f.CompanyId:(await (0,c.o)(`INSERT INTO [dbo].[MedicineCompanies] ([CompanyName], [Slug], [StoreId], [CreatedByUserId], [UpdatedByUserId])
                       OUTPUT INSERTED.[CompanyId]
                       VALUES (@name, @slug, @storeId, @actorId, @actorId)`,[{name:"name",type:d.sql.NVarChar(150),value:g.manufacturer.slice(0,150)},{name:"slug",type:d.sql.NVarChar(150),value:e},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId},{name:"actorId",type:d.sql.UniqueIdentifier,value:b.actor.userId}],a)).CompanyId,r.set(e,h)}}let j=(0,f.A)({brandName:g.brandName,strength:g.strength,dosageForm:g.dosageForm,packSize:g.packSize}),l=s.get(j)??null;if(!l){let f=await (0,c.o)("SELECT [MedicineId] FROM [dbo].[Medicines] WHERE [NormalizedKey] = @key",[{name:"key",type:d.sql.NVarChar(320),value:j}],a);l=f?f.MedicineId:(await (0,c.o)(`INSERT INTO [dbo].[Medicines]
                     ([BrandName], [GenericName], [CategoryId], [CompanyId], [DosageForm], [Strength],
                      [PackSize], [NormalizedKey], [RequiresPrescription], [Description],
                      [CreatedByUserId], [UpdatedByUserId])
                   OUTPUT INSERTED.[MedicineId]
                   VALUES (@brand, @generic, @catId, @compId, @form, @strength, @pack, @key, @rx, @desc, @actorId, @actorId)`,[{name:"brand",type:d.sql.NVarChar(180),value:g.brandName},{name:"generic",type:d.sql.NVarChar(220),value:g.genericName},{name:"catId",type:d.sql.UniqueIdentifier,value:e},{name:"compId",type:d.sql.UniqueIdentifier,value:h},{name:"form",type:d.sql.NVarChar(60),value:g.dosageForm},{name:"strength",type:d.sql.NVarChar(60),value:g.strength},{name:"pack",type:d.sql.NVarChar(60),value:g.packSize},{name:"key",type:d.sql.NVarChar(320),value:j},{name:"rx",type:d.sql.Bit,value:g.requiresPrescription},{name:"desc",type:d.sql.NVarChar(500),value:g.description??null},{name:"actorId",type:d.sql.UniqueIdentifier,value:b.actor.userId}],a)).MedicineId,s.set(j,l)}let p=(g.batchNumber??"").trim().toUpperCase(),t=await (0,c.o)(`SELECT [StoreMedicineId]
               FROM [dbo].[StoreMedicines]
               WHERE [StoreId] = @storeId AND [MedicineId] = @medId AND [BatchNumberNorm] = @batchNorm`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId},{name:"medId",type:d.sql.UniqueIdentifier,value:l},{name:"batchNorm",type:d.sql.NVarChar(60),value:p}],a),u=g.expiryDate?new Date(g.expiryDate):null;if(t){if("SKIP_EXISTING"===k){o+=1;continue}await (0,c.N)(`UPDATE [dbo].[StoreMedicines]
                 SET [StoreSku] = COALESCE(@sku, [StoreSku]),
                     [BatchNumber] = @batch,
                     [ExpiryDate] = @expiry,
                     [Quantity] = @qty,
                     [LowStockThreshold] = @threshold,
                     [MRP] = @mrp,
                     [SellingPrice] = @price,
                     [IsAvailable] = @isAvailable,
                     [IsActive] = 1,
                     [RackLocation] = COALESCE(@rack, [RackLocation]),
                     [LastUploadId] = @uploadId,
                     [UpdatedByUserId] = @actorId,
                     [UpdatedAt] = SYSUTCDATETIME()
                 WHERE [StoreMedicineId] = @invId AND [StoreId] = @storeId`,[{name:"invId",type:d.sql.UniqueIdentifier,value:t.StoreMedicineId},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId},{name:"sku",type:d.sql.NVarChar(60),value:g.medicineCode},{name:"batch",type:d.sql.NVarChar(60),value:g.batchNumber},{name:"expiry",type:d.sql.Date,value:u},{name:"qty",type:d.sql.Int,value:g.stockQty},{name:"threshold",type:d.sql.Int,value:g.lowStockThreshold},{name:"mrp",type:d.sql.Decimal(12,2),value:g.mrp},{name:"price",type:d.sql.Decimal(12,2),value:g.sellingPrice},{name:"isAvailable",type:d.sql.Bit,value:0!==g.stockQty&&g.isAvailable},{name:"rack",type:d.sql.NVarChar(60),value:g.rackLocation},{name:"uploadId",type:d.sql.UniqueIdentifier,value:i},{name:"actorId",type:d.sql.UniqueIdentifier,value:b.actor.userId}],a),n+=1}else await (0,c.N)(`INSERT INTO [dbo].[StoreMedicines]
                   ([StoreId], [MedicineId], [StoreSku], [BatchNumber], [ExpiryDate],
                    [Quantity], [LowStockThreshold], [MRP], [SellingPrice],
                    [IsAvailable], [IsActive], [RackLocation], [LastUploadId],
                    [CreatedByUserId], [UpdatedByUserId])
                 VALUES
                   (@storeId, @medId, @sku, @batch, @expiry,
                    @qty, @threshold, @mrp, @price,
                    @isAvailable, 1, @rack, @uploadId, @actorId, @actorId)`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId},{name:"medId",type:d.sql.UniqueIdentifier,value:l},{name:"sku",type:d.sql.NVarChar(60),value:g.medicineCode},{name:"batch",type:d.sql.NVarChar(60),value:g.batchNumber},{name:"expiry",type:d.sql.Date,value:u},{name:"qty",type:d.sql.Int,value:g.stockQty},{name:"threshold",type:d.sql.Int,value:g.lowStockThreshold},{name:"mrp",type:d.sql.Decimal(12,2),value:g.mrp},{name:"price",type:d.sql.Decimal(12,2),value:g.sellingPrice},{name:"isAvailable",type:d.sql.Bit,value:0!==g.stockQty&&g.isAvailable},{name:"rack",type:d.sql.NVarChar(60),value:g.rackLocation},{name:"uploadId",type:d.sql.UniqueIdentifier,value:i},{name:"actorId",type:d.sql.UniqueIdentifier,value:b.actor.userId}],a),m+=1}catch(e){p+=1,await (0,c.N)(`INSERT INTO [dbo].[MedicineExcelUploadErrors]
                 ([UploadId], [StoreId], [RowNumber], [ErrorCode], [ErrorMessage], [RawRowJson])
               VALUES (@uploadId, @storeId, @rowNum, N'DB_WRITE_ERROR', @msg, @raw)`,[{name:"uploadId",type:d.sql.UniqueIdentifier,value:i},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId},{name:"rowNum",type:d.sql.Int,value:g.rowNumber},{name:"msg",type:d.sql.NVarChar(500),value:(e instanceof Error?e.message:"Failed to save row").slice(0,500)},{name:"raw",type:d.sql.NVarChar(d.sql.MAX),value:JSON.stringify(g).slice(0,4e3)}],a)}})}let g=j.ErrorCount+p,t=j.SkippedCount+o,u=m+n===0&&g>0?"FAILED":g>0?"PARTIAL":"COMPLETED";await (0,c.N)(`UPDATE [dbo].[MedicineExcelUploads]
       SET [Status] = @status,
           [InsertedCount] = @ins,
           [UpdatedCount] = @upd,
           [SkippedCount] = @skip,
           [ErrorCount] = @err,
           [CompletedAt] = SYSUTCDATETIME(),
           [SummaryJson] = NULL
       WHERE [UploadId] = @uploadId AND [StoreId] = @storeId`,[{name:"status",type:d.sql.NVarChar(32),value:u},{name:"ins",type:d.sql.Int,value:m},{name:"upd",type:d.sql.Int,value:n},{name:"skip",type:d.sql.Int,value:t},{name:"err",type:d.sql.Int,value:g},{name:"uploadId",type:d.sql.UniqueIdentifier,value:i},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId}]),await (0,h.X)({storeId:b.storeId,actorUserId:b.actor.userId,actorRoleCode:(0,e.j)(b.actor),action:"EXCEL_UPLOAD_COMMITTED",entityType:"MedicineExcelUploads",entityId:i,newValues:{status:u,duplicateStrategy:k,insertedCount:m,updatedCount:n,skippedCount:t,errorCount:g},ipAddress:a.ipAddress,userAgent:a.userAgent})}catch(a){throw await (0,c.N)(`UPDATE [dbo].[MedicineExcelUploads]
       SET [Status] = N'FAILED', [CompletedAt] = SYSUTCDATETIME()
       WHERE [UploadId] = @uploadId AND [StoreId] = @storeId`,[{name:"uploadId",type:d.sql.UniqueIdentifier,value:i},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId}]).catch(()=>{}),a}return{...await (0,c.o)(`SELECT [UploadId], [FileName], [ImportMode], [Status], [TotalRows], [InsertedCount],
            [UpdatedCount], [SkippedCount], [ErrorCount], [StartedAt], [CompletedAt]
     FROM [dbo].[MedicineExcelUploads]
     WHERE [UploadId] = @uploadId AND [StoreId] = @storeId`,[{name:"uploadId",type:d.sql.UniqueIdentifier,value:i},{name:"storeId",type:d.sql.UniqueIdentifier,value:b.storeId}]),duplicateStrategy:k}},"E",0,async function(a,b){let e=await (0,c.o)(`SELECT
       up.[UploadId], up.[StoreId], up.[FileName], up.[FileSizeBytes], up.[ImportMode],
       up.[Status], up.[TotalRows], up.[InsertedCount], up.[UpdatedCount], up.[SkippedCount],
       up.[ErrorCount], up.[StartedAt], up.[CompletedAt], up.[CreatedAt],
       u.[FullName] AS [UploadedByName], u.[Email] AS [UploadedByEmail]
     FROM [dbo].[MedicineExcelUploads] up
     INNER JOIN [dbo].[Users] u ON u.[UserId] = up.[UploadedByUserId]
     WHERE up.[UploadId] = @uploadId AND up.[StoreId] = @storeId`,[{name:"uploadId",type:d.sql.UniqueIdentifier,value:b},{name:"storeId",type:d.sql.UniqueIdentifier,value:a.storeId}]);if(!e)throw g.a.notFound("Upload batch not found in this store.");return{upload:e,errors:await (0,c.O)(`SELECT [UploadErrorId], [RowNumber], [ColumnName], [ErrorCode], [ErrorMessage], [RawRowJson], [CreatedAt]
     FROM [dbo].[MedicineExcelUploadErrors]
     WHERE [UploadId] = @uploadId AND [StoreId] = @storeId
     ORDER BY [RowNumber] ASC`,[{name:"uploadId",type:d.sql.UniqueIdentifier,value:b},{name:"storeId",type:d.sql.UniqueIdentifier,value:a.storeId}])}},"j",0,async function(a,b,e){let f=await (0,c.o)("SELECT COUNT_BIG(1) AS Total FROM [dbo].[MedicineExcelUploads] WHERE [StoreId] = @storeId",[{name:"storeId",type:d.sql.UniqueIdentifier,value:a.storeId}]);return{items:await (0,c.O)(`SELECT
       up.[UploadId], up.[StoreId], up.[FileName], up.[FileSizeBytes], up.[ImportMode],
       up.[Status], up.[TotalRows], up.[InsertedCount], up.[UpdatedCount], up.[SkippedCount],
       up.[ErrorCount], up.[StartedAt], up.[CompletedAt], up.[CreatedAt],
       u.[FullName] AS [UploadedByName], u.[Email] AS [UploadedByEmail]
     FROM [dbo].[MedicineExcelUploads] up
     INNER JOIN [dbo].[Users] u ON u.[UserId] = up.[UploadedByUserId]
     WHERE up.[StoreId] = @storeId
     ORDER BY up.[CreatedAt] DESC
     OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:a.storeId},{name:"offset",type:d.sql.Int,value:(b-1)*e},{name:"pageSize",type:d.sql.Int,value:e}]),total:Number(f?.Total??0)}},"x",0,async function(a){let{ctx:g,fileName:k,fileSizeBytes:l,buffer:m,importMode:n}=a,o=await (0,i.f)(m,k),p=b.default.createHash("sha256").update(m).digest("hex"),q=await (0,c.O)(`SELECT
       m.[NormalizedKey],
       sm.[BatchNumberNorm],
       sm.[Quantity],
       sm.[MRP],
       sm.[SellingPrice],
       sm.[ExpiryDate]
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     WHERE sm.[StoreId] = @storeId AND sm.[IsActive] = 1`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:g.storeId}]),r=new Map;for(let a of q){let b=`${a.NormalizedKey}::${(a.BatchNumberNorm??"").trim().toUpperCase()}`;r.set(b,{Quantity:Number(a.Quantity??0),MRP:null!==a.MRP&&void 0!==a.MRP?Number(a.MRP):null,SellingPrice:null!==a.SellingPrice&&void 0!==a.SellingPrice?Number(a.SellingPrice):null,ExpiryDate:a.ExpiryDate?new Date(a.ExpiryDate).toISOString().slice(0,10):null})}let s=new Date().toISOString().slice(0,10),t=0,u=0,v=o.validRows.map(a=>{let b=(0,f.A)({brandName:a.brandName,strength:a.strength,dosageForm:a.dosageForm,packSize:a.packSize}),c=(a.batchNumber??"").trim().toUpperCase(),d=r.get(`${b}::${c}`);return d?u+=1:t+=1,{...a,previewAction:d?"UPDATE":"INSERT",existingQuantity:d?d.Quantity:null,existingMrp:d?d.MRP:null,existingSellingPrice:d?d.SellingPrice:null,existingExpiryDate:d?d.ExpiryDate:null,isExpired:!!(a.expiryDate&&a.expiryDate.slice(0,10)<s)}});return(0,c.P)(async b=>{let f=(await (0,c.o)(`INSERT INTO [dbo].[MedicineExcelUploads]
         ([StoreId], [UploadedByUserId], [FileName], [FileSizeBytes], [FileHashSha256],
          [ImportMode], [Status], [TotalRows], [SkippedCount], [ErrorCount], [SummaryJson])
       OUTPUT INSERTED.[UploadId]
       VALUES
         (@storeId, @userId, @fileName, @fileSize, @sha256,
          @mode, N'PREVIEW', @totalRows, @skipped, @errors, @summaryJson)`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:g.storeId},{name:"userId",type:d.sql.UniqueIdentifier,value:g.actor.userId},{name:"fileName",type:d.sql.NVarChar(255),value:k.slice(0,255)},{name:"fileSize",type:d.sql.BigInt,value:l},{name:"sha256",type:d.sql.Char(64),value:p},{name:"mode",type:d.sql.NVarChar(32),value:n},{name:"totalRows",type:d.sql.Int,value:o.totalRows},{name:"skipped",type:d.sql.Int,value:o.duplicateRowsInFile},{name:"errors",type:d.sql.Int,value:o.errors.length},{name:"summaryJson",type:d.sql.NVarChar(d.sql.MAX),value:JSON.stringify({validRows:o.validRows,detectedColumns:o.detectedColumns,insertCount:t,updateCount:u})}],b)).UploadId;for(let a of o.errors.slice(0,2e3))await (0,c.N)(`INSERT INTO [dbo].[MedicineExcelUploadErrors]
           ([UploadId], [StoreId], [RowNumber], [ErrorCode], [ErrorMessage], [RawRowJson])
         VALUES (@uploadId, @storeId, @rowNum, @code, @msg, @raw)`,[{name:"uploadId",type:d.sql.UniqueIdentifier,value:f},{name:"storeId",type:d.sql.UniqueIdentifier,value:g.storeId},{name:"rowNum",type:d.sql.Int,value:a.rowNumber},{name:"code",type:d.sql.NVarChar(60),value:a.errorCode},{name:"msg",type:d.sql.NVarChar(500),value:a.errorMessage.slice(0,500)},{name:"raw",type:d.sql.NVarChar(d.sql.MAX),value:JSON.stringify(a.rawRow).slice(0,4e3)}],b);return await (0,h.X)({storeId:g.storeId,actorUserId:g.actor.userId,actorRoleCode:(0,e.j)(g.actor),action:"EXCEL_UPLOAD_PREVIEWED",entityType:"MedicineExcelUploads",entityId:f,newValues:{fileName:k,importMode:n,totalRows:o.totalRows,validCount:o.validRows.length,insertCount:t,updateCount:u,errorCount:o.errors.length,duplicateRowsInFile:o.duplicateRowsInFile},ipAddress:a.ipAddress,userAgent:a.userAgent},b),{uploadId:f,fileName:k,importMode:n,maxFileSizeMb:(0,j.i)(),totalRows:o.totalRows,validCount:o.validRows.length,insertCount:t,updateCount:u,errorCount:o.errors.length,duplicateRowsInFile:o.duplicateRowsInFile,detectedColumns:o.detectedColumns,sampleRows:v.slice(0,50),sampleErrors:o.errors.slice(0,50).map(a=>({rowNumber:a.rowNumber,errorCode:a.errorCode,errorMessage:a.errorMessage,medicineName:"string"==typeof a.rawRow.brandName?a.rawRow.brandName:null,batchNumber:"string"==typeof a.rawRow.batchNumber?a.rawRow.batchNumber:null}))}})}])}];

//# sourceMappingURL=src_modules_excel-import_excel-import_service_ts_1ocg5iykckk29._.js.map