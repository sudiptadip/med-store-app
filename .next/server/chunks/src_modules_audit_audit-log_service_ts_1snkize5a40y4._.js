module.exports=[70916,a=>{"use strict";var b=a.i(73629),c=a.i(69846);a.s(["M",0,async function(a){let d=["1 = 1"],e=[];a.storeId&&(d.push("a.[StoreId] = @storeId"),e.push({name:"storeId",type:c.sql.UniqueIdentifier,value:a.storeId})),a.actorUserId&&(d.push("a.[ActorUserId] = @actorUserId"),e.push({name:"actorUserId",type:c.sql.UniqueIdentifier,value:a.actorUserId})),a.action&&(d.push("a.[Action] LIKE @action ESCAPE '\\'"),e.push({name:"action",type:c.sql.NVarChar(100),value:`%${a.action.replace(/([%_[\]\\])/g,"\\$1")}%`})),a.entityType&&(d.push("a.[EntityType] = @entityType"),e.push({name:"entityType",type:c.sql.NVarChar(80),value:a.entityType}));let f=d.join(" AND "),g=(a.page-1)*a.pageSize,h=await (0,b.o)(`SELECT COUNT_BIG(1) AS Total FROM [dbo].[AuditLogs] a WHERE ${f}`,e);return{items:await (0,b.O)(`SELECT
       a.[AuditLogId], a.[StoreId], s.[StoreName], s.[Slug] AS [StoreSlug],
       a.[ActorUserId], u.[FullName] AS [ActorName], u.[Email] AS [ActorEmail],
       a.[ActorRoleCode], a.[Action], a.[EntityType], a.[EntityId],
       a.[OldValuesJson], a.[NewValuesJson], a.[IpAddress], a.[CreatedAt]
     FROM [dbo].[AuditLogs] a
     LEFT JOIN [dbo].[MedicalStores] s ON s.[StoreId] = a.[StoreId]
     LEFT JOIN [dbo].[Users] u ON u.[UserId] = a.[ActorUserId]
     WHERE ${f}
     ORDER BY a.[CreatedAt] DESC
     OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,[...e,{name:"offset",type:c.sql.Int,value:g},{name:"pageSize",type:c.sql.Int,value:a.pageSize}]),total:Number(h?.Total??0)}},"X",0,async function(a,d){try{await (0,b.N)(`INSERT INTO [dbo].[AuditLogs]
        ([StoreId], [ActorUserId], [ActorRoleCode], [Action], [EntityType], [EntityId], [OldValuesJson], [NewValuesJson], [IpAddress], [UserAgent])
       VALUES
        (@storeId, @actorUserId, @actorRoleCode, @action, @entityType, @entityId, @oldValuesJson, @newValuesJson, @ipAddress, @userAgent)`,[{name:"storeId",type:c.sql.UniqueIdentifier,value:a.storeId??null},{name:"actorUserId",type:c.sql.UniqueIdentifier,value:a.actorUserId??null},{name:"actorRoleCode",type:c.sql.NVarChar(50),value:a.actorRoleCode},{name:"action",type:c.sql.NVarChar(80),value:a.action},{name:"entityType",type:c.sql.NVarChar(80),value:a.entityType},{name:"entityId",type:c.sql.NVarChar(64),value:a.entityId??null},{name:"oldValuesJson",type:c.sql.NVarChar(c.sql.MAX),value:a.oldValues?JSON.stringify(a.oldValues):null},{name:"newValuesJson",type:c.sql.NVarChar(c.sql.MAX),value:a.newValues?JSON.stringify(a.newValues):null},{name:"ipAddress",type:c.sql.NVarChar(64),value:a.ipAddress??null},{name:"userAgent",type:c.sql.NVarChar(500),value:a.userAgent??null}],d)}catch(a){console.error("[AUDIT_LOG_ERROR]",a)}}])}];

//# sourceMappingURL=src_modules_audit_audit-log_service_ts_1snkize5a40y4._.js.map