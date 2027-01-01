module.exports=[38634,91534,a=>{"use strict";var b=a.i(71724),c=a.i(5954),d=a.i(80473),e=a.i(4147),f=a.i(68221);let g=b.z.object({brandName:c.z.string().trim().min(1).max(180),genericName:c.z.string().trim().min(1).max(220),categoryId:f.C.nullable().optional(),companyId:f.C.nullable().optional(),dosageForm:(0,f.z)(60),strength:(0,f.z)(60),packSize:(0,f.z)(60),barcode:(0,f.z)(64),requiresPrescription:d.z.boolean().default(!1),description:(0,f.z)(500)}),h=g.partial().extend({isActive:d.z.boolean().optional()}),i=f.t.extend({q:c.z.string().trim().max(120).optional(),categoryId:f.C.optional(),companyId:f.C.optional(),requiresPrescription:e.z.enum(["true","false"]).optional().transform(a=>void 0===a?void 0:"true"===a),isActive:e.z.enum(["true","false"]).optional().transform(a=>void 0===a||"true"===a),sortBy:e.z.enum(["brandName","genericName","createdAt","updatedAt"]).default("brandName"),sortDir:e.z.enum(["asc","desc"]).default("asc")}),j=b.z.object({categoryName:c.z.string().trim().min(2).max(100),description:(0,f.z)(300),parentCategoryId:f.C.nullable().optional()}),k=b.z.object({companyName:c.z.string().trim().min(2).max(150),shortCode:(0,f.z)(30),country:(0,f.z)(80),websiteUrl:(0,f.z)(250)});a.s(["A",0,j,"R",0,g,"k",0,k,"l",0,h,"v",0,i],38634);var l=a.i(73629),m=a.i(69846),n=a.i(53661),o=a.i(20352),p=a.i(70916);let q={brandName:"m.[BrandName]",genericName:"m.[GenericName]",createdAt:"m.[CreatedAt]",updatedAt:"m.[UpdatedAt]"};a.s(["E",0,async function(a){let b=await (0,l.o)(`UPDATE [dbo].[Medicines]
     SET [IsActive] = 0, [UpdatedByUserId] = @actorId, [UpdatedAt] = SYSUTCDATETIME()
     OUTPUT INSERTED.[MedicineId]
     WHERE [MedicineId] = @id AND [IsActive] = 1`,[{name:"id",type:m.sql.UniqueIdentifier,value:a.medicineId},{name:"actorId",type:m.sql.UniqueIdentifier,value:a.actor.userId}]);if(!b)throw o.a.notFound("Active medicine not found.");return await (0,p.X)({actorUserId:a.actor.userId,actorRoleCode:(0,n.j)(a.actor),action:"MEDICINE_CATALOG_DEACTIVATED",entityType:"Medicines",entityId:a.medicineId,ipAddress:a.ipAddress,userAgent:a.userAgent}),b},"U",0,async function(a){let b=await (0,l.o)(`SELECT [MedicineId], [BrandName], [Strength], [DosageForm], [PackSize]
     FROM [dbo].[Medicines] WHERE [MedicineId] = @id`,[{name:"id",type:m.sql.UniqueIdentifier,value:a.medicineId}]);if(!b)throw o.a.notFound("Medicine not found.");let{input:c}=a,d=["[UpdatedAt] = SYSUTCDATETIME()","[UpdatedByUserId] = @actorId"],e=[{name:"id",type:m.sql.UniqueIdentifier,value:a.medicineId},{name:"actorId",type:m.sql.UniqueIdentifier,value:a.actor.userId}],g=c.brandName??b.BrandName,h=void 0!==c.strength?c.strength:b.Strength,i=void 0!==c.dosageForm?c.dosageForm:b.DosageForm,j=void 0!==c.packSize?c.packSize:b.PackSize;if(void 0!==c.brandName||void 0!==c.strength||void 0!==c.dosageForm||void 0!==c.packSize){let a=(0,f.A)({brandName:g,strength:h,dosageForm:i,packSize:j});d.push("[NormalizedKey] = @normalizedKey"),e.push({name:"normalizedKey",type:m.sql.NVarChar(320),value:a})}void 0!==c.brandName&&(d.push("[BrandName] = @brandName"),e.push({name:"brandName",type:m.sql.NVarChar(180),value:c.brandName})),void 0!==c.genericName&&(d.push("[GenericName] = @genericName"),e.push({name:"genericName",type:m.sql.NVarChar(220),value:c.genericName})),void 0!==c.categoryId&&(d.push("[CategoryId] = @categoryId"),e.push({name:"categoryId",type:m.sql.UniqueIdentifier,value:c.categoryId})),void 0!==c.companyId&&(d.push("[CompanyId] = @companyId"),e.push({name:"companyId",type:m.sql.UniqueIdentifier,value:c.companyId})),void 0!==c.dosageForm&&(d.push("[DosageForm] = @dosageForm"),e.push({name:"dosageForm",type:m.sql.NVarChar(60),value:c.dosageForm})),void 0!==c.strength&&(d.push("[Strength] = @strength"),e.push({name:"strength",type:m.sql.NVarChar(60),value:c.strength})),void 0!==c.packSize&&(d.push("[PackSize] = @packSize"),e.push({name:"packSize",type:m.sql.NVarChar(60),value:c.packSize})),void 0!==c.barcode&&(d.push("[Barcode] = @barcode"),e.push({name:"barcode",type:m.sql.NVarChar(64),value:c.barcode})),void 0!==c.requiresPrescription&&(d.push("[RequiresPrescription] = @rx"),e.push({name:"rx",type:m.sql.Bit,value:c.requiresPrescription})),void 0!==c.description&&(d.push("[Description] = @description"),e.push({name:"description",type:m.sql.NVarChar(500),value:c.description})),void 0!==c.isActive&&(d.push("[IsActive] = @isActive"),e.push({name:"isActive",type:m.sql.Bit,value:c.isActive}));let k=await (0,l.o)(`UPDATE [dbo].[Medicines] SET ${d.join(", ")} OUTPUT INSERTED.* WHERE [MedicineId] = @id`,e);return await (0,p.X)({actorUserId:a.actor.userId,actorRoleCode:(0,n.j)(a.actor),action:"MEDICINE_CATALOG_UPDATED",entityType:"Medicines",entityId:a.medicineId,newValues:c,ipAddress:a.ipAddress,userAgent:a.userAgent}),k},"X",0,async function(a,b){let c=(0,f.c)(b.categoryName,100);if(!c)throw o.a.badRequest("Category name must contain letters or numbers.");let d=(0,n.L)(a,"SUPER_ADMIN"),e=d?null:a.stores[0]?.storeId??null;if(!d&&!e)throw o.a.forbidden("Store assignment required to create a category.");return(0,l.o)(`INSERT INTO [dbo].[MedicineCategories]
       ([CategoryName], [Slug], [Description], [ParentCategoryId], [StoreId], [CreatedByUserId], [UpdatedByUserId])
     OUTPUT INSERTED.*
     VALUES (@name, @slug, @desc, @parent, @storeId, @actorId, @actorId)`,[{name:"name",type:m.sql.NVarChar(100),value:b.categoryName},{name:"slug",type:m.sql.NVarChar(100),value:c},{name:"desc",type:m.sql.NVarChar(300),value:b.description??null},{name:"parent",type:m.sql.UniqueIdentifier,value:b.parentCategoryId??null},{name:"storeId",type:m.sql.UniqueIdentifier,value:e},{name:"actorId",type:m.sql.UniqueIdentifier,value:a.userId}])},"Y",0,async function(a){let b=!!a&&(0,n.L)(a,"SUPER_ADMIN"),c=a?.stores[0]?.storeId??null;return b?(0,l.O)(`SELECT c.[CategoryId], c.[CategoryName], c.[Slug], c.[Description], c.[ParentCategoryId],
              c.[StoreId], s.[StoreName], c.[IsActive]
       FROM [dbo].[MedicineCategories] c
       LEFT JOIN [dbo].[MedicalStores] s ON s.[StoreId] = c.[StoreId]
       WHERE c.[IsActive] = 1
       ORDER BY CASE WHEN c.[StoreId] IS NULL THEN 0 ELSE 1 END, c.[CategoryName] ASC`):(0,l.O)(`SELECT c.[CategoryId], c.[CategoryName], c.[Slug], c.[Description], c.[ParentCategoryId],
            c.[StoreId], c.[IsActive]
     FROM [dbo].[MedicineCategories] c
     WHERE c.[IsActive] = 1
       AND (c.[StoreId] IS NULL ${c?"OR c.[StoreId] = @storeId":""})
     ORDER BY c.[CategoryName] ASC`,c?[{name:"storeId",type:m.sql.UniqueIdentifier,value:c}]:[])},"g",0,async function(a){let{input:b,actor:c}=a,d=(0,n.L)(c,"SUPER_ADMIN"),e=c.stores[0]?.storeId??null;if(!d&&b.categoryId){let a=await (0,l.o)("SELECT [StoreId] FROM [dbo].[MedicineCategories] WHERE [CategoryId] = @id AND [IsActive] = 1",[{name:"id",type:m.sql.UniqueIdentifier,value:b.categoryId}]);if(!a||a.StoreId&&a.StoreId.toLowerCase()!==(e??"").toLowerCase())throw o.a.forbidden("Selected category does not belong to your store.")}if(!d&&b.companyId){let a=await (0,l.o)("SELECT [StoreId] FROM [dbo].[MedicineCompanies] WHERE [CompanyId] = @id AND [IsActive] = 1",[{name:"id",type:m.sql.UniqueIdentifier,value:b.companyId}]);if(!a||a.StoreId&&a.StoreId.toLowerCase()!==(e??"").toLowerCase())throw o.a.forbidden("Selected company does not belong to your store.")}let g=(0,f.A)({brandName:b.brandName,strength:b.strength,dosageForm:b.dosageForm,packSize:b.packSize}),h=await (0,l.o)("SELECT [MedicineId] FROM [dbo].[Medicines] WHERE [NormalizedKey] = @key",[{name:"key",type:m.sql.NVarChar(320),value:g}]);if(h)throw o.a.conflict("This medicine already exists in the master catalog.",{brandName:[`Existing MedicineId: ${h.MedicineId}`]});let i=await (0,l.o)(`INSERT INTO [dbo].[Medicines]
       ([BrandName], [GenericName], [CategoryId], [CompanyId], [DosageForm], [Strength],
        [PackSize], [Barcode], [NormalizedKey], [RequiresPrescription], [Description],
        [CreatedByUserId], [UpdatedByUserId])
     OUTPUT INSERTED.*
     VALUES
       (@brandName, @genericName, @categoryId, @companyId, @dosageForm, @strength,
        @packSize, @barcode, @normalizedKey, @rx, @description,
        @actorId, @actorId)`,[{name:"brandName",type:m.sql.NVarChar(180),value:b.brandName},{name:"genericName",type:m.sql.NVarChar(220),value:b.genericName},{name:"categoryId",type:m.sql.UniqueIdentifier,value:b.categoryId??null},{name:"companyId",type:m.sql.UniqueIdentifier,value:b.companyId??null},{name:"dosageForm",type:m.sql.NVarChar(60),value:b.dosageForm??null},{name:"strength",type:m.sql.NVarChar(60),value:b.strength??null},{name:"packSize",type:m.sql.NVarChar(60),value:b.packSize??null},{name:"barcode",type:m.sql.NVarChar(64),value:b.barcode??null},{name:"normalizedKey",type:m.sql.NVarChar(320),value:g},{name:"rx",type:m.sql.Bit,value:b.requiresPrescription},{name:"description",type:m.sql.NVarChar(500),value:b.description??null},{name:"actorId",type:m.sql.UniqueIdentifier,value:c.userId}]);return await (0,p.X)({storeId:c.stores[0]?.storeId??null,actorUserId:c.userId,actorRoleCode:(0,n.j)(c),action:"MEDICINE_CATALOG_CREATED",entityType:"Medicines",entityId:i.MedicineId,newValues:{brandName:b.brandName,genericName:b.genericName},ipAddress:a.ipAddress,userAgent:a.userAgent}),i},"h",0,async function(a,b){let c=(0,f.c)(b.companyName,150);if(!c)throw o.a.badRequest("Company name must contain letters or numbers.");let d=(0,n.L)(a,"SUPER_ADMIN"),e=d?null:a.stores[0]?.storeId??null;if(!d&&!e)throw o.a.forbidden("Store assignment required to create a company.");return(0,l.o)(`INSERT INTO [dbo].[MedicineCompanies]
       ([CompanyName], [Slug], [ShortCode], [Country], [WebsiteUrl], [StoreId], [CreatedByUserId], [UpdatedByUserId])
     OUTPUT INSERTED.*
     VALUES (@name, @slug, @shortCode, @country, @websiteUrl, @storeId, @actorId, @actorId)`,[{name:"name",type:m.sql.NVarChar(150),value:b.companyName},{name:"slug",type:m.sql.NVarChar(150),value:c},{name:"shortCode",type:m.sql.NVarChar(30),value:b.shortCode??null},{name:"country",type:m.sql.NVarChar(80),value:b.country??null},{name:"websiteUrl",type:m.sql.NVarChar(250),value:b.websiteUrl??null},{name:"storeId",type:m.sql.UniqueIdentifier,value:e},{name:"actorId",type:m.sql.UniqueIdentifier,value:a.userId}])},"i",0,async function(a,b){let c=!!b&&(0,n.L)(b,"SUPER_ADMIN"),d=c?null:b?.stores[0]?.storeId??null,e=["m.[IsActive] = @isActive"],g=[{name:"isActive",type:m.sql.Bit,value:a.isActive}];if(!c){if(!d)return{items:[],total:0};g.push({name:"actorStoreId",type:m.sql.UniqueIdentifier,value:d}),e.push(`(
      EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] sm WHERE sm.[MedicineId] = m.[MedicineId] AND sm.[StoreId] = @actorStoreId)
      OR EXISTS (SELECT 1 FROM [dbo].[StoreUsers] su WHERE su.[UserId] = m.[CreatedByUserId] AND su.[StoreId] = @actorStoreId)
      OR m.[CreatedByUserId] IS NULL
      OR EXISTS (
        SELECT 1 FROM [dbo].[UserRoles] ur
        INNER JOIN [dbo].[Roles] r ON r.[RoleId] = ur.[RoleId]
        WHERE ur.[UserId] = m.[CreatedByUserId] AND r.[RoleCode] = N'SUPER_ADMIN'
      )
    )`)}if(a.categoryId&&(e.push("m.[CategoryId] = @categoryId"),g.push({name:"categoryId",type:m.sql.UniqueIdentifier,value:a.categoryId})),a.companyId&&(e.push("m.[CompanyId] = @companyId"),g.push({name:"companyId",type:m.sql.UniqueIdentifier,value:a.companyId})),void 0!==a.requiresPrescription&&(e.push("m.[RequiresPrescription] = @rx"),g.push({name:"rx",type:m.sql.Bit,value:a.requiresPrescription})),a.q){let b=`%${(0,f.q)(a.q)}%`;e.push("(m.[BrandName] LIKE @q ESCAPE '\\' OR m.[GenericName] LIKE @q ESCAPE '\\' OR m.[Barcode] LIKE @q ESCAPE '\\')"),g.push({name:"q",type:m.sql.NVarChar(150),value:b})}let h=e.join(" AND "),i=q[a.sortBy]??"m.[BrandName]",j="desc"===a.sortDir?"DESC":"ASC",k=(a.page-1)*a.pageSize,o=await (0,l.o)(`SELECT COUNT_BIG(1) AS Total FROM [dbo].[Medicines] m WHERE ${h}`,g);return{items:await (0,l.O)(`SELECT
       m.[MedicineId], m.[BrandName], m.[GenericName], m.[DosageForm], m.[Strength],
       m.[PackSize], m.[Barcode], m.[RequiresPrescription], m.[Description], m.[IsActive],
       cat.[CategoryId], cat.[CategoryName],
       comp.[CompanyId], comp.[CompanyName],
       m.[CreatedAt], m.[UpdatedAt]
     FROM [dbo].[Medicines] m
     LEFT JOIN [dbo].[MedicineCategories] cat ON ${c?"cat.[CategoryId] = m.[CategoryId]":"cat.[CategoryId] = m.[CategoryId] AND (cat.[StoreId] IS NULL OR cat.[StoreId] = @actorStoreId)"}
     LEFT JOIN [dbo].[MedicineCompanies] comp ON ${c?"comp.[CompanyId] = m.[CompanyId]":"comp.[CompanyId] = m.[CompanyId] AND (comp.[StoreId] IS NULL OR comp.[StoreId] = @actorStoreId)"}
     WHERE ${h}
     ORDER BY ${i} ${j}
     OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,[...g,{name:"offset",type:m.sql.Int,value:k},{name:"pageSize",type:m.sql.Int,value:a.pageSize}]),total:Number(o?.Total??0)}},"r",0,async function(a){let b=!!a&&(0,n.L)(a,"SUPER_ADMIN"),c=a?.stores[0]?.storeId??null;return b?(0,l.O)(`SELECT c.[CompanyId], c.[CompanyName], c.[Slug], c.[ShortCode], c.[Country], c.[WebsiteUrl],
              c.[StoreId], s.[StoreName], c.[IsActive]
       FROM [dbo].[MedicineCompanies] c
       LEFT JOIN [dbo].[MedicalStores] s ON s.[StoreId] = c.[StoreId]
       WHERE c.[IsActive] = 1
       ORDER BY CASE WHEN c.[StoreId] IS NULL THEN 0 ELSE 1 END, c.[CompanyName] ASC`):(0,l.O)(`SELECT c.[CompanyId], c.[CompanyName], c.[Slug], c.[ShortCode], c.[Country], c.[WebsiteUrl],
            c.[StoreId], c.[IsActive]
     FROM [dbo].[MedicineCompanies] c
     WHERE c.[IsActive] = 1
       AND (c.[StoreId] IS NULL ${c?"OR c.[StoreId] = @storeId":""})
     ORDER BY c.[CompanyName] ASC`,c?[{name:"storeId",type:m.sql.UniqueIdentifier,value:c}]:[])},"w",0,async function(a,b){let c=!!b&&(0,n.L)(b,"SUPER_ADMIN"),d=c?null:b?.stores[0]?.storeId??null;if(!c&&!d)throw o.a.notFound("Medicine not found.");let e=[{name:"medicineId",type:m.sql.UniqueIdentifier,value:a}],f="",g="cat.[CategoryId] = m.[CategoryId]",h="comp.[CompanyId] = m.[CompanyId]";!c&&d&&(e.push({name:"actorStoreId",type:m.sql.UniqueIdentifier,value:d}),f=`AND (
      EXISTS (SELECT 1 FROM [dbo].[StoreMedicines] sm WHERE sm.[MedicineId] = m.[MedicineId] AND sm.[StoreId] = @actorStoreId)
      OR EXISTS (SELECT 1 FROM [dbo].[StoreUsers] su WHERE su.[UserId] = m.[CreatedByUserId] AND su.[StoreId] = @actorStoreId)
      OR m.[CreatedByUserId] IS NULL
      OR EXISTS (
        SELECT 1 FROM [dbo].[UserRoles] ur
        INNER JOIN [dbo].[Roles] r ON r.[RoleId] = ur.[RoleId]
        WHERE ur.[UserId] = m.[CreatedByUserId] AND r.[RoleCode] = N'SUPER_ADMIN'
      )
    )`,g="cat.[CategoryId] = m.[CategoryId] AND (cat.[StoreId] IS NULL OR cat.[StoreId] = @actorStoreId)",h="comp.[CompanyId] = m.[CompanyId] AND (comp.[StoreId] IS NULL OR comp.[StoreId] = @actorStoreId)");let i=await (0,l.o)(`SELECT
       m.[MedicineId], m.[BrandName], m.[GenericName], m.[DosageForm], m.[Strength],
       m.[PackSize], m.[Barcode], m.[RequiresPrescription], m.[Description], m.[IsActive],
       cat.[CategoryId], cat.[CategoryName],
       comp.[CompanyId], comp.[CompanyName],
       m.[CreatedAt], m.[UpdatedAt]
     FROM [dbo].[Medicines] m
     LEFT JOIN [dbo].[MedicineCategories] cat ON ${g}
     LEFT JOIN [dbo].[MedicineCompanies] comp ON ${h}
     WHERE m.[MedicineId] = @medicineId ${f}`,e);if(!i)throw o.a.notFound("Medicine not found.");return i}],91534)}];

//# sourceMappingURL=src_modules_medicines_medicines-v1_schemas_ts_198xynnmxtbb0._.js.map