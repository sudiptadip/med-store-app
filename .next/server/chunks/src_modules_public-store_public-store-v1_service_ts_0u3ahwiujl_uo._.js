module.exports=[61089,a=>{"use strict";var b=a.i(54799),c=a.i(73629),d=a.i(69846),e=a.i(68221),f=a.i(56104);function g(a){if(!a)return null;let b=new Date(a);return Number.isNaN(b.getTime())?null:b.toISOString().slice(0,10)}function h(a){let b=new Date(Date.UTC(a.getUTCFullYear(),a.getUTCMonth(),a.getUTCDate())),c=b.getUTCDay();return b.setUTCDate(b.getUTCDate()+(0===c?-6:1-c)),b.toISOString().slice(0,10)}a.s(["F",0,async function(a,b){let e=a.trim().toLowerCase(),f=await (0,c.o)(`SELECT [StoreId]
     FROM [dbo].[MedicalStores]
     WHERE [Slug] = @slug AND [IsActive] = 1 AND [IsPublicVisible] = 1 AND [DeletedAt] IS NULL`,[{name:"slug",type:d.sql.NVarChar(80),value:e}]);if(!f)return null;let g=await (0,c.o)(`INSERT INTO [dbo].[StoreComplaintsFeedback]
       ([StoreId], [SubmissionType], [CustomerName], [Phone], [Email], [Subject], [Message], [Status])
     OUTPUT INSERTED.[SubmissionId], INSERTED.[SubmissionType], INSERTED.[Status], INSERTED.[CreatedAt]
     VALUES
       (@storeId, @type, @name, @phone, @email, @subject, @message, N'OPEN')`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:f.StoreId},{name:"type",type:d.sql.NVarChar(30),value:b.submissionType},{name:"name",type:d.sql.NVarChar(120),value:b.customerName},{name:"phone",type:d.sql.NVarChar(30),value:b.phone??null},{name:"email",type:d.sql.NVarChar(160),value:b.email??null},{name:"subject",type:d.sql.NVarChar(150),value:b.subject??null},{name:"message",type:d.sql.NVarChar(1e3),value:b.message}]);return g?{submissionId:g.SubmissionId,submissionType:g.SubmissionType,status:g.Status,createdAt:new Date(g.CreatedAt).toISOString()}:null},"M",0,async function(a){let e=a.trim().toLowerCase();if(!e)return null;let f=await (0,c.o)(`SELECT
       [StoreId], [StoreName], [OwnerName], [Slug], [LogoUrl],
       [StoreType], [FirmName], [LicensedPremises], [DisclosureAuthority],
       [LicenseNumber], [GstNumber],
       [Phone], [Email], [AddressLine1], [AddressLine2],
       [City], [District], [State], [PostalCode], [Country], [OpeningHours],
       [PharmacistName], [PharmacistQualification], [PharmacistRegNo],
       [PharmacistCouncil], [PharmacistDutyHours], [PharmacistPhotoUrl],
       [LastStockPublishedAt], [StockWeekOf],
       [ShowPricesPublicly], [ShowExactQtyPublicly], [UpdatedAt]
     FROM [dbo].[MedicalStores]
     WHERE [Slug] = @slug AND [IsActive] = 1 AND [IsPublicVisible] = 1 AND [DeletedAt] IS NULL`,[{name:"slug",type:d.sql.NVarChar(80),value:e}]);if(!f)return null;let[i,j,k,l,m]=await Promise.all([(0,c.O)(`SELECT
         cat.[Slug] AS [CategorySlug],
         cat.[CategoryName],
         COUNT(DISTINCT m.[MedicineId]) AS [MedicineCount]
       FROM [dbo].[StoreMedicines] sm
       INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
       INNER JOIN [dbo].[MedicineCategories] cat ON cat.[CategoryId] = m.[CategoryId]
       WHERE sm.[StoreId] = @storeId
         AND sm.[IsActive] = 1
         AND m.[IsActive] = 1
         AND cat.[IsActive] = 1
         AND (cat.[StoreId] IS NULL OR cat.[StoreId] = @storeId)
       GROUP BY cat.[Slug], cat.[CategoryName]
       ORDER BY cat.[CategoryName] ASC`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:f.StoreId}]),(0,c.o)(`SELECT COUNT(DISTINCT sm.[MedicineId]) AS [Total]
       FROM [dbo].[StoreMedicines] sm
       INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
       WHERE sm.[StoreId] = @storeId AND sm.[IsActive] = 1 AND m.[IsActive] = 1`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:f.StoreId}]),(0,c.O)(`SELECT [LicenceId], [LicenceNumber], [FormType], [LicenceHolder], [ValidFrom], [ValidUntil], [Status]
       FROM [dbo].[StoreLicences]
       WHERE [StoreId] = @storeId
       ORDER BY [FormType] DESC, [LicenceNumber] ASC`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:f.StoreId}]),(0,c.O)(`SELECT m.[BrandName], sm.[MRP], sm.[PTR], sm.[SellingPrice], sm.[Quantity]
       FROM [dbo].[StoreMedicines] sm
       INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
       WHERE sm.[StoreId] = @storeId AND sm.[IsActive] = 1 AND m.[IsActive] = 1
       ORDER BY m.[BrandName] ASC, sm.[StoreMedicineId] ASC`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:f.StoreId}]),(0,c.O)(`SELECT TOP 6 [UploadId], [CompletedAt], [CreatedAt], [TotalRows], [FileHashSha256]
       FROM [dbo].[MedicineExcelUploads]
       WHERE [StoreId] = @storeId AND [Status] IN (N'COMPLETED', N'PARTIAL')
       ORDER BY ISNULL([CompletedAt], [CreatedAt]) DESC`,[{name:"storeId",type:d.sql.UniqueIdentifier,value:f.StoreId}])]),n=Number(j?.Total??0),o=[f.Slug,...l.map(a=>`${a.BrandName}|${a.MRP??""}|${a.PTR??""}|${a.SellingPrice??""}|${a.Quantity}`)].join("\n"),p=b.default.createHash("sha256").update(o).digest("hex"),q=f.UpdatedAt?new Date(f.UpdatedAt):new Date,r=f.LastStockPublishedAt?new Date(f.LastStockPublishedAt):q,s=g(f.StockWeekOf)??h(r),t=[{label:"Current week",weekOf:s,publishedAt:r.toISOString(),itemCount:n,checksum:p},...m.map((a,c)=>{let d=new Date(a.CompletedAt?a.CompletedAt:a.CreatedAt);return{label:`Upload snapshot #${c+1}`,weekOf:h(d),publishedAt:d.toISOString(),itemCount:Number(a.TotalRows??n),checksum:a.FileHashSha256?.trim()||b.default.createHash("sha256").update(`${f.Slug}:${a.UploadId}:${d.toISOString()}`).digest("hex")}})],u=k.length>0?k.map(a=>({licenceId:a.LicenceId,licenceNumber:a.LicenceNumber,formType:a.FormType,licenceHolder:a.LicenceHolder,validFrom:g(a.ValidFrom),validUntil:g(a.ValidUntil),status:a.Status||"Active"})):f.LicenseNumber?[{licenceId:"primary",licenceNumber:f.LicenseNumber,formType:"20 / 21",licenceHolder:f.OwnerName||f.StoreName,validFrom:null,validUntil:null,status:"Active"}]:[],v=f.PharmacistName?{name:f.PharmacistName,qualification:f.PharmacistQualification,regNo:f.PharmacistRegNo,council:f.PharmacistCouncil,dutyHours:f.PharmacistDutyHours??f.OpeningHours,photoUrl:f.PharmacistPhotoUrl}:null;return{storeName:f.StoreName,ownerName:f.OwnerName,slug:f.Slug,logoUrl:f.LogoUrl,storeType:f.StoreType,firmName:f.FirmName??f.StoreName,licensedPremises:f.LicensedPremises,disclosureAuthority:f.DisclosureAuthority??(f.State?`Food Safety & Drug Administration, ${f.State}`:null),licenseNumber:f.LicenseNumber,gstNumber:f.GstNumber,phone:f.Phone,email:f.Email,addressLine1:f.AddressLine1,addressLine2:f.AddressLine2,city:f.City,district:f.District,state:f.State,postalCode:f.PostalCode,country:f.Country,openingHours:f.OpeningHours,pharmacist:v,licences:u,showPricesPublicly:!!f.ShowPricesPublicly,showExactQtyPublicly:!!f.ShowExactQtyPublicly,lastStockPublishedAt:r.toISOString(),stockWeekOf:s,recordChecksum:p,weeklySnapshots:t,updatedAt:q.toISOString(),categories:i.map(a=>({slug:a.CategorySlug,name:a.CategoryName,count:Number(a.MedicineCount??0)})),totalMedicines:n}},"l",0,async function(a,b){let g=a.trim().toLowerCase(),h=Math.max(1,Math.floor(b.page??1)),i=Math.min(Math.max(1,Math.floor(b.pageSize??12)),50),j="desc"===b.sortDir?"DESC":"ASC",k=await (0,c.o)(`SELECT [StoreId], [ShowPricesPublicly], [ShowExactQtyPublicly]
     FROM [dbo].[MedicalStores]
     WHERE [Slug] = @slug AND [IsActive] = 1 AND [IsPublicVisible] = 1 AND [DeletedAt] IS NULL`,[{name:"slug",type:d.sql.NVarChar(80),value:g}]);if(!k)return null;let l=["sm.[StoreId] = @storeId","sm.[IsActive] = 1","m.[IsActive] = 1"],m=[{name:"storeId",type:d.sql.UniqueIdentifier,value:k.StoreId}],n=b.category?.trim().toLowerCase();n&&"all"!==n&&(l.push("cat.[Slug] = @category AND (cat.[StoreId] IS NULL OR cat.[StoreId] = @storeId)"),m.push({name:"category",type:d.sql.NVarChar(100),value:n}));let o=b.q?.trim();if(o){let a=(0,f.f)(o);if(a.length>0){let b=a.map((a,b)=>{let c=`q${b}`;return m.push({name:c,type:d.sql.NVarChar(150),value:`%${(0,e.q)(a)}%`}),`(m.[BrandName] LIKE @${c} ESCAPE '\\' OR m.[GenericName] LIKE @${c} ESCAPE '\\' OR m.[Strength] LIKE @${c} ESCAPE '\\' OR comp.[CompanyName] LIKE @${c} ESCAPE '\\')`});l.push(`(${b.join(" OR ")})`)}}let p=b.inStockOnly?"HAVING SUM(CASE WHEN sm.[IsAvailable] = 1 THEN sm.[Quantity] ELSE 0 END) > 0":"",q=l.join(" AND "),r="sellingPrice"===b.sortBy&&k.ShowPricesPublicly?`CASE WHEN MIN(sm.[SellingPrice]) IS NULL THEN 1 ELSE 0 END ASC, MIN(sm.[SellingPrice]) ${j}, m.[BrandName] ASC`:`m.[BrandName] ${j}`,s=await (0,c.o)(`SELECT COUNT_BIG(1) AS Total FROM (
       SELECT m.[MedicineId]
       FROM [dbo].[StoreMedicines] sm
       INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
       LEFT JOIN [dbo].[MedicineCategories] cat ON cat.[CategoryId] = m.[CategoryId]
       LEFT JOIN [dbo].[MedicineCompanies] comp ON comp.[CompanyId] = m.[CompanyId]
       WHERE ${q}
       GROUP BY m.[MedicineId]
       ${p}
     ) agg`,m),t=await (0,c.O)(`SELECT
       m.[MedicineId], m.[BrandName], m.[GenericName], m.[DosageForm],
       m.[Strength], m.[PackSize], m.[RequiresPrescription],
       cat.[CategoryName], cat.[Slug] AS [CategorySlug], comp.[CompanyName],
       SUM(CASE WHEN sm.[IsAvailable] = 1 THEN sm.[Quantity] ELSE 0 END) AS [AvailableQty],
       MIN(sm.[LowStockThreshold]) AS [MinThreshold],
       MIN(sm.[MRP]) AS [MinMRP],
       MIN(sm.[PTR]) AS [MinPTR],
       MIN(sm.[SellingPrice]) AS [MinSellingPrice],
       MAX(sm.[UpdatedAt]) AS [LastUpdatedAt],
       COUNT(1) AS [BatchCount]
     FROM [dbo].[StoreMedicines] sm
     INNER JOIN [dbo].[Medicines] m ON m.[MedicineId] = sm.[MedicineId]
     LEFT JOIN [dbo].[MedicineCategories] cat ON cat.[CategoryId] = m.[CategoryId]
     LEFT JOIN [dbo].[MedicineCompanies] comp ON comp.[CompanyId] = m.[CompanyId]
     WHERE ${q}
     GROUP BY
       m.[MedicineId], m.[BrandName], m.[GenericName], m.[DosageForm],
       m.[Strength], m.[PackSize], m.[RequiresPrescription],
       cat.[CategoryName], cat.[Slug], comp.[CompanyName]
     ${p}
     ORDER BY ${r}
     OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,[...m,{name:"offset",type:d.sql.Int,value:(h-1)*i},{name:"pageSize",type:d.sql.Int,value:i}]),u=Number(s?.Total??0),v=!!k.ShowPricesPublicly,w=!!k.ShowExactQtyPublicly;return{items:t.map(a=>{let b;if(null===a.AvailableQty||void 0===a.AvailableQty||0===a.BatchCount)b="UNKNOWN";else{let c=Number(a.AvailableQty),d=Number(a.MinThreshold??10);b=c<=0?"OUT_OF_STOCK":c<=d?"LIMITED_STOCK":"IN_STOCK"}return{medicineId:a.MedicineId,brandName:a.BrandName,genericName:a.GenericName,dosageForm:a.DosageForm,strength:a.Strength,packSize:a.PackSize,categoryName:a.CategoryName,categorySlug:a.CategorySlug,companyName:a.CompanyName,requiresPrescription:!!a.RequiresPrescription,availabilityStatus:b,mrp:v&&null!==a.MinMRP?Number(a.MinMRP):null,ptr:v&&null!==a.MinPTR?Number(a.MinPTR):null,sellingPrice:v&&null!==a.MinSellingPrice?Number(a.MinSellingPrice):null,quantity:w&&null!==a.AvailableQty?Number(a.AvailableQty):null,updatedAt:a.LastUpdatedAt?new Date(a.LastUpdatedAt).toISOString():new Date().toISOString()}}),meta:{page:h,pageSize:i,total:u,totalPages:Math.max(1,Math.ceil(u/i))}}}])}];

//# sourceMappingURL=src_modules_public-store_public-store-v1_service_ts_0u3ahwiujl_uo._.js.map