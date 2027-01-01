module.exports=[12485,a=>{"use strict";var b=a.i(73629),c=a.i(69846),d=a.i(53661),e=a.i(68221),f=a.i(56104),g=a.i(20352),h=a.i(70916);let i={brandName:"m.[BrandName]",quantity:"sm.[Quantity]",sellingPrice:"sm.[SellingPrice]",expiryDate:"sm.[ExpiryDate]",updatedAt:"sm.[UpdatedAt]"};a.s(["G",0,async function(a,d){let e=await (0,b.o)(`SELECT sm.[StoreMedicineId], m.[BrandName], sm.[BatchNumber], sm.[Quantity]
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     WHERE sm.[StoreMedicineId] = @id AND sm.[StoreId] = @storeId`,[{name:"id",type:c.sql.UniqueIdentifier,value:d},{name:"storeId",type:c.sql.UniqueIdentifier,value:a.storeId}]);if(!e)throw g.a.notFound("Inventory item not found in this store.");return{item:e,history:(await (0,b.O)(`SELECT TOP 50
       a.[AuditLogId], a.[Action], a.[OldValuesJson], a.[NewValuesJson],
       a.[ActorRoleCode], a.[CreatedAt],
       u.[FullName] AS [ActorName], u.[Email] AS [ActorEmail]
     FROM [dbo].[AuditLogs] a
     LEFT JOIN [dbo].[Users] u ON u.[UserId] = a.[ActorUserId]
     WHERE a.[StoreId] = @storeId
       AND a.[EntityType] = N'StoreMedicines'
       AND a.[EntityId] = @entityId
     ORDER BY a.[CreatedAt] DESC`,[{name:"storeId",type:c.sql.UniqueIdentifier,value:a.storeId},{name:"entityId",type:c.sql.NVarChar(64),value:d}])).map(a=>{let b=null,c=null;try{a.OldValuesJson&&(b=JSON.parse(a.OldValuesJson))}catch{b=null}try{a.NewValuesJson&&(c=JSON.parse(a.NewValuesJson))}catch{c=null}let d="number"==typeof b?.Quantity?b.Quantity:"number"==typeof b?.quantity?b.quantity:null,e="number"==typeof c?.quantity?c.quantity:"number"==typeof c?.Quantity?c.Quantity:null;return{auditLogId:a.AuditLogId,action:a.Action,actorName:a.ActorName||"Store User",actorEmail:a.ActorEmail,actorRoleCode:a.ActorRoleCode,oldQuantity:d,newQuantity:e,quantityDelta:null!==d&&null!==e?e-d:null,oldValues:b,newValues:c,createdAt:a.CreatedAt}})}},"H",0,async function(a){let{ctx:e,storeMedicineId:f,input:i}=a;if(void 0!==i.quantity&&i.quantity<0)throw g.a.badRequest("Stock quantity cannot be negative.",{quantity:["Must be 0 or greater."]});let j=await (0,b.o)(`SELECT [Quantity], [MRP], [SellingPrice], [IsAvailable]
     FROM [dbo].[StoreMedicines]
     WHERE [StoreMedicineId] = @id AND [StoreId] = @storeId`,[{name:"id",type:c.sql.UniqueIdentifier,value:f},{name:"storeId",type:c.sql.UniqueIdentifier,value:e.storeId}]);if(!j)throw g.a.notFound("Inventory item not found in this store.");let k=void 0!==i.mrp?i.mrp:j.MRP,l=void 0!==i.sellingPrice?i.sellingPrice:j.SellingPrice;if(null!=k&&null!=l&&l>k)throw g.a.badRequest("Selling price cannot exceed MRP.",{sellingPrice:["Must be less than or equal to MRP."]});let m=["[UpdatedAt] = SYSUTCDATETIME()","[UpdatedByUserId] = @actorId"],n=[{name:"id",type:c.sql.UniqueIdentifier,value:f},{name:"storeId",type:c.sql.UniqueIdentifier,value:e.storeId},{name:"actorId",type:c.sql.UniqueIdentifier,value:e.actor.userId}];if(void 0!==i.storeSku&&(m.push("[StoreSku] = @sku"),n.push({name:"sku",type:c.sql.NVarChar(60),value:i.storeSku})),void 0!==i.batchNumber&&(m.push("[BatchNumber] = @batch"),n.push({name:"batch",type:c.sql.NVarChar(60),value:i.batchNumber})),void 0!==i.expiryDate&&(m.push("[ExpiryDate] = @expiry"),n.push({name:"expiry",type:c.sql.Date,value:i.expiryDate?new Date(`${i.expiryDate}T00:00:00Z`):null})),void 0!==i.quantity&&(m.push("[Quantity] = @qty"),n.push({name:"qty",type:c.sql.Int,value:i.quantity})),void 0!==i.lowStockThreshold&&(m.push("[LowStockThreshold] = @threshold"),n.push({name:"threshold",type:c.sql.Int,value:i.lowStockThreshold})),void 0!==i.mrp&&(m.push("[MRP] = @mrp"),n.push({name:"mrp",type:c.sql.Decimal(12,2),value:i.mrp})),void 0!==i.ptr&&(m.push("[PTR] = @ptr"),n.push({name:"ptr",type:c.sql.Decimal(12,2),value:i.ptr})),void 0!==i.sellingPrice&&(m.push("[SellingPrice] = @price"),n.push({name:"price",type:c.sql.Decimal(12,2),value:i.sellingPrice})),void 0!==i.isAvailable||0===i.quantity){let a=0!==i.quantity&&(i.isAvailable??j.IsAvailable);m.push("[IsAvailable] = @isAvailable"),n.push({name:"isAvailable",type:c.sql.Bit,value:a})}void 0!==i.isActive&&(m.push("[IsActive] = @isActive"),n.push({name:"isActive",type:c.sql.Bit,value:i.isActive})),void 0!==i.rackLocation&&(m.push("[RackLocation] = @rack"),n.push({name:"rack",type:c.sql.NVarChar(60),value:i.rackLocation})),void 0!==i.internalNotes&&(m.push("[InternalNotes] = @notes"),n.push({name:"notes",type:c.sql.NVarChar(250),value:i.internalNotes}));let o=await (0,b.o)(`UPDATE [dbo].[StoreMedicines]
     SET ${m.join(", ")}
     OUTPUT INSERTED.*
     WHERE [StoreMedicineId] = @id AND [StoreId] = @storeId`,n);return await (0,h.X)({storeId:e.storeId,actorUserId:e.actor.userId,actorRoleCode:(0,d.j)(e.actor),action:"INVENTORY_UPDATED",entityType:"StoreMedicines",entityId:f,oldValues:j,newValues:i,ipAddress:a.ipAddress,userAgent:a.userAgent}),o},"P",0,async function(a,d){let e=await (0,b.o)(`SELECT
       sm.[StoreMedicineId], sm.[StoreId], sm.[MedicineId], sm.[StoreSku],
       sm.[BatchNumber], sm.[ExpiryDate], sm.[Quantity], sm.[LowStockThreshold],
       sm.[MRP], sm.[PTR], sm.[SellingPrice], sm.[IsAvailable], sm.[IsActive],
       sm.[RackLocation], sm.[InternalNotes], sm.[LastUploadId],
       sm.[CreatedByUserId], sm.[UpdatedByUserId], sm.[CreatedAt], sm.[UpdatedAt],
       m.[BrandName], m.[GenericName], m.[DosageForm], m.[Strength], m.[PackSize],
       m.[RequiresPrescription], cat.[CategoryName], comp.[CompanyName]
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     LEFT JOIN [dbo].[MedicineCategories] cat ON cat.[CategoryId] = m.[CategoryId]
     LEFT JOIN [dbo].[MedicineCompanies] comp ON comp.[CompanyId] = m.[CompanyId]
     WHERE sm.[StoreMedicineId] = @id AND sm.[StoreId] = @storeId AND sm.[IsActive] = 1`,[{name:"id",type:c.sql.UniqueIdentifier,value:d},{name:"storeId",type:c.sql.UniqueIdentifier,value:a.storeId}]);if(!e)throw g.a.notFound("Inventory item not found in this store.");return e},"S",0,async function(a,d){let g=["sm.[StoreId] = @storeId","sm.[IsActive] = 1"],h=[{name:"storeId",type:c.sql.UniqueIdentifier,value:a.storeId}];d.categoryId&&(g.push("m.[CategoryId] = @categoryId"),h.push({name:"categoryId",type:c.sql.UniqueIdentifier,value:d.categoryId})),"in_stock"===d.availability?g.push("sm.[IsAvailable] = 1 AND sm.[Quantity] > 0"):"low_stock"===d.availability?g.push("sm.[IsAvailable] = 1 AND sm.[Quantity] > 0 AND sm.[Quantity] <= sm.[LowStockThreshold]"):"out_of_stock"===d.availability?g.push("(sm.[IsAvailable] = 0 OR sm.[Quantity] = 0)"):"expiring_soon"===d.availability&&g.push("sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] <= DATEADD(DAY, 90, CAST(SYSUTCDATETIME() AS DATE))"),"expired"===d.expiry?g.push("sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] < CAST(SYSUTCDATETIME() AS DATE)"):"expiring_30"===d.expiry?g.push("sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] >= CAST(SYSUTCDATETIME() AS DATE) AND sm.[ExpiryDate] <= DATEADD(DAY, 30, CAST(SYSUTCDATETIME() AS DATE))"):"expiring_90"===d.expiry&&g.push("sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] >= CAST(SYSUTCDATETIME() AS DATE) AND sm.[ExpiryDate] <= DATEADD(DAY, 90, CAST(SYSUTCDATETIME() AS DATE))");let j=!1;if(d.q){let a=(0,f.f)(d.q);if(a.length>0){j=!0;let b=a.map((a,b)=>{let d=`q${b}`;return h.push({name:d,type:c.sql.NVarChar(150),value:`%${(0,e.q)(a)}%`}),`(m.[BrandName] LIKE @${d} ESCAPE '\\' OR m.[GenericName] LIKE @${d} ESCAPE '\\' OR comp.[CompanyName] LIKE @${d} ESCAPE '\\' OR sm.[StoreSku] LIKE @${d} ESCAPE '\\' OR sm.[BatchNumber] LIKE @${d} ESCAPE '\\')`});g.push(`(${b.join(" OR ")})`)}}let k=g.join(" AND "),l=i[d.sortBy]??"sm.[UpdatedAt]",m="asc"===d.sortDir?"ASC":"DESC",n=(d.page-1)*d.pageSize,o=j?"LEFT JOIN [dbo].[MedicineCompanies] comp ON comp.[CompanyId] = m.[CompanyId]":"",p=await (0,b.o)(`SELECT COUNT_BIG(1) AS Total
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     ${o}
     WHERE ${k}`,h);return{items:await (0,b.O)(`SELECT
       sm.[StoreMedicineId], sm.[StoreId], sm.[MedicineId], sm.[StoreSku],
       sm.[BatchNumber], sm.[ExpiryDate], sm.[Quantity], sm.[LowStockThreshold],
       sm.[MRP], sm.[PTR], sm.[SellingPrice], sm.[IsAvailable], sm.[IsActive],
       sm.[RackLocation], sm.[InternalNotes], sm.[LastUploadId],
       sm.[CreatedAt], sm.[UpdatedAt],
       CASE
         WHEN sm.[ExpiryDate] IS NOT NULL AND sm.[ExpiryDate] < CAST(SYSUTCDATETIME() AS DATE) THEN CAST(1 AS BIT)
         ELSE CAST(0 AS BIT)
       END AS [IsExpired],
       CASE
         WHEN sm.[IsAvailable] = 0 OR sm.[Quantity] = 0 THEN N'OUT_OF_STOCK'
         WHEN sm.[Quantity] <= sm.[LowStockThreshold] THEN N'LOW_STOCK'
         ELSE N'IN_STOCK'
       END AS [AvailabilityStatus],
       m.[BrandName], m.[GenericName], m.[DosageForm], m.[Strength], m.[PackSize],
       m.[RequiresPrescription],
       cat.[CategoryName], comp.[CompanyName]
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     LEFT JOIN [dbo].[MedicineCategories] cat ON cat.[CategoryId] = m.[CategoryId]
     LEFT JOIN [dbo].[MedicineCompanies] comp ON comp.[CompanyId] = m.[CompanyId]
     WHERE ${k}
     ORDER BY ${l} ${m}
     OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,[...h,{name:"offset",type:c.sql.Int,value:n},{name:"pageSize",type:c.sql.Int,value:d.pageSize}]),total:Number(p?.Total??0)}},"V",0,async function(a){let{ctx:e,input:f}=a;if(f.quantity<0)throw g.a.badRequest("Stock quantity cannot be negative.",{quantity:["Must be 0 or greater."]});let i=await (0,b.o)("SELECT [MedicineId], [BrandName] FROM [dbo].[Medicines] WHERE [MedicineId] = @medId AND [IsActive] = 1",[{name:"medId",type:c.sql.UniqueIdentifier,value:f.medicineId}]);if(!i)throw g.a.notFound("Referenced master medicine does not exist or is inactive.");let j=await (0,b.o)(`INSERT INTO [dbo].[StoreMedicines]
       ([StoreId], [MedicineId], [StoreSku], [BatchNumber], [ExpiryDate],
        [Quantity], [LowStockThreshold], [MRP], [PTR], [SellingPrice],
        [IsAvailable], [IsActive], [RackLocation], [InternalNotes],
        [CreatedByUserId], [UpdatedByUserId])
     OUTPUT INSERTED.*
     VALUES
       (@storeId, @medId, @sku, @batch, @expiry,
        @qty, @threshold, @mrp, @ptr, @price,
        @isAvailable, 1, @rack, @notes,
        @actorId, @actorId)`,[{name:"storeId",type:c.sql.UniqueIdentifier,value:e.storeId},{name:"medId",type:c.sql.UniqueIdentifier,value:f.medicineId},{name:"sku",type:c.sql.NVarChar(60),value:f.storeSku??null},{name:"batch",type:c.sql.NVarChar(60),value:f.batchNumber??null},{name:"expiry",type:c.sql.Date,value:f.expiryDate?new Date(`${f.expiryDate}T00:00:00Z`):null},{name:"qty",type:c.sql.Int,value:f.quantity},{name:"threshold",type:c.sql.Int,value:f.lowStockThreshold},{name:"mrp",type:c.sql.Decimal(12,2),value:f.mrp??null},{name:"ptr",type:c.sql.Decimal(12,2),value:f.ptr??null},{name:"price",type:c.sql.Decimal(12,2),value:f.sellingPrice??null},{name:"isAvailable",type:c.sql.Bit,value:0!==f.quantity&&f.isAvailable},{name:"rack",type:c.sql.NVarChar(60),value:f.rackLocation??null},{name:"notes",type:c.sql.NVarChar(250),value:f.internalNotes??null},{name:"actorId",type:c.sql.UniqueIdentifier,value:e.actor.userId}]);return await (0,h.X)({storeId:e.storeId,actorUserId:e.actor.userId,actorRoleCode:(0,d.j)(e.actor),action:"INVENTORY_CREATED",entityType:"StoreMedicines",entityId:j.StoreMedicineId,newValues:{brandName:i.BrandName,batchNumber:f.batchNumber,quantity:f.quantity,sellingPrice:f.sellingPrice},ipAddress:a.ipAddress,userAgent:a.userAgent}),j},"x",0,async function(a){let e=await (0,b.o)(`UPDATE [dbo].[StoreMedicines]
     SET [IsActive] = 0, [IsAvailable] = 0, [UpdatedByUserId] = @actorId, [UpdatedAt] = SYSUTCDATETIME()
     OUTPUT INSERTED.[StoreMedicineId]
     WHERE [StoreMedicineId] = @id AND [StoreId] = @storeId AND [IsActive] = 1`,[{name:"id",type:c.sql.UniqueIdentifier,value:a.storeMedicineId},{name:"storeId",type:c.sql.UniqueIdentifier,value:a.ctx.storeId},{name:"actorId",type:c.sql.UniqueIdentifier,value:a.ctx.actor.userId}]);if(!e)throw g.a.notFound("Inventory item not found in this store.");return await (0,h.X)({storeId:a.ctx.storeId,actorUserId:a.ctx.actor.userId,actorRoleCode:(0,d.j)(a.ctx.actor),action:"INVENTORY_DELETED",entityType:"StoreMedicines",entityId:a.storeMedicineId,ipAddress:a.ipAddress,userAgent:a.userAgent}),{deleted:!0,storeMedicineId:e.StoreMedicineId}}])}];

//# sourceMappingURL=src_modules_inventory_inventory_service_ts_1w017tvbdgc-v._.js.map