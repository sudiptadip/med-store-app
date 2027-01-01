module.exports=[12521,86435,a=>{"use strict";var b=a.i(73629),c=a.i(69846),d=a.i(20352),e=a.i(70916),f=a.i(5954),g=a.i(71724),h=a.i(4147),i=a.i(80473),j=a.i(88107),k=a.i(205);let l=["DRAFT","PUBLISHED","ARCHIVED"];function m(a){return a.toLowerCase().trim().replace(/[^a-z0-9\s-]/g,"").replace(/[\s_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,180)}function n(a){return Math.max(1,Math.ceil(a.replace(/[#>*_`\-\[\]()]/g," ").trim().split(/\s+/).filter(Boolean).length/200))}let o=f.z.string().trim().max(500).refine(function(a){let b=a.trim();if(!b||b.startsWith("/")&&!b.startsWith("//"))return!0;try{let a=new URL(b);return"https:"===a.protocol||"http:"===a.protocol||"mailto:"===a.protocol||"tel:"===a.protocol}catch{return!1}},"URL must start with https://, http://, or /").optional().nullable().transform(a=>a&&a.length>0?a:null),p=a=>f.z.string().trim().max(a).optional().nullable().transform(a=>a&&a.length>0?a:null),q=f.z.string().trim().toLowerCase().min(3,"Slug must be at least 3 characters.").max(180,"Slug must be at most 180 characters.").regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/,"Slug can only contain lowercase letters, numbers, and single hyphens."),r=g.z.object({title:f.z.string().trim().min(3,"Title is required (min 3 characters).").max(200),slug:q.optional(),excerpt:p(500),content:f.z.string().trim().min(20,"Article content must be at least 20 characters."),coverImageUrl:o,coverImageAlt:p(200),category:p(100),tags:p(500),authorName:f.z.string().trim().min(2).max(120).optional().default("Upgrade Pharma Editorial"),status:h.z.enum(l).optional().default("DRAFT"),isFeatured:i.z.boolean().optional().default(!1),readingTimeMinutes:j.z.coerce.number().int().min(1).max(120).optional(),metaTitle:p(160),metaDescription:p(320),metaKeywords:p(500),canonicalUrl:o,ogImageUrl:o,noIndex:i.z.boolean().optional().default(!1),publishedAt:f.z.string().datetime({offset:!0}).optional().nullable().or(k.z.literal("").transform(()=>null))}),s=r.partial(),t=g.z.object({q:f.z.string().trim().max(120).optional(),status:h.z.enum(l).optional(),category:f.z.string().trim().max(100).optional(),page:j.z.coerce.number().int().min(1).default(1),pageSize:j.z.coerce.number().int().min(1).max(100).default(20)}),u=g.z.object({q:f.z.string().trim().max(120).optional(),category:f.z.string().trim().max(100).optional(),tag:f.z.string().trim().max(80).optional(),page:j.z.coerce.number().int().min(1).default(1),pageSize:j.z.coerce.number().int().min(1).max(50).default(12)});a.s(["$",0,n,"A",0,s,"C",0,u,"n",0,t,"p",0,m,"y",0,r],86435);let v=`
  [PostId], [Title], [Slug], [Excerpt], [CoverImageUrl], [CoverImageAlt],
  [Category], [Tags], [AuthorName], [Status], [IsFeatured], [ReadingTimeMinutes],
  [ViewCount], [MetaTitle], [MetaDescription], [MetaKeywords], [CanonicalUrl],
  [OgImageUrl], [NoIndex], [PublishedAt], [CreatedAt], [UpdatedAt]
`,w=`
  ${v}, [Content], [AuthorUserId]
`;function x(a){return 208===(a?.number??a?.originalError?.info?.number)}function y(a){if(x(a))throw d.a.badRequest("Blog table (dbo.BlogPosts) is not created yet. Run database/11_create_blog_tables.sql on MedStorePlatformDb first.");let b=a?.number??a?.originalError?.info?.number;if(2627===b||2601===b)throw d.a.conflict("A blog post with this URL slug already exists.",{slug:["Choose a different unique slug."]});throw a}function z(a){let b=a.trim();if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b))throw d.a.badRequest("Invalid blog post ID.");return b}async function A(a){let d=z(a);try{return await (0,b.o)(`SELECT ${w}
       FROM [dbo].[BlogPosts]
       WHERE [PostId] = @postId AND [DeletedAt] IS NULL`,[{name:"postId",type:c.sql.UniqueIdentifier,value:d}])}catch(a){y(a)}}a.s(["A",0,async function(a){try{let d=["[DeletedAt] IS NULL","[Status] = N'PUBLISHED'","([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())"],e=[];a.category&&(d.push("[Category] = @category"),e.push({name:"category",type:c.sql.NVarChar(100),value:a.category})),a.tag&&(d.push("[Tags] LIKE @tag"),e.push({name:"tag",type:c.sql.NVarChar(120),value:`%${a.tag}%`})),a.q&&(d.push("([Title] LIKE @search OR [Excerpt] LIKE @search OR [Tags] LIKE @search OR [Category] LIKE @search)"),e.push({name:"search",type:c.sql.NVarChar(200),value:`%${a.q}%`}));let f=d.join(" AND "),g=(a.page-1)*a.pageSize,[h,i,j]=await Promise.all([(0,b.O)(`SELECT ${v}
         FROM [dbo].[BlogPosts]
         WHERE ${f}
         ORDER BY [IsFeatured] DESC, ISNULL([PublishedAt], [CreatedAt]) DESC
         OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,[...e,{name:"offset",type:c.sql.Int,value:g},{name:"pageSize",type:c.sql.Int,value:a.pageSize}]),(0,b.o)(`SELECT COUNT(*) AS [Total] FROM [dbo].[BlogPosts] WHERE ${f}`,e),(0,b.O)(`SELECT [Category], COUNT(*) AS [PostCount]
         FROM [dbo].[BlogPosts]
         WHERE [DeletedAt] IS NULL
           AND [Status] = N'PUBLISHED'
           AND [Category] IS NOT NULL
           AND LTRIM(RTRIM([Category])) <> N''
         GROUP BY [Category]
         ORDER BY [PostCount] DESC, [Category] ASC`)]);return{items:h,total:Number(i?.Total??0),categories:j,tableMissing:!1}}catch(a){if(x(a))return{items:[],total:0,categories:[],tableMissing:!0};throw a}},"E",0,async function(){try{return await (0,b.O)(`SELECT [Slug], [UpdatedAt], [PublishedAt]
       FROM [dbo].[BlogPosts]
       WHERE [DeletedAt] IS NULL
         AND [Status] = N'PUBLISHED'
         AND [NoIndex] = 0
         AND ([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())
       ORDER BY ISNULL([PublishedAt], [CreatedAt]) DESC`)}catch{return[]}},"G",0,async function(a){let{actor:f,input:g,ipAddress:h,userAgent:i}=a,j=g.slug||m(g.title);if(!j||j.length<3)throw d.a.badRequest("Could not generate a valid slug from the title.",{slug:["Enter a lowercase URL slug with at least 3 characters."]});let k=g.readingTimeMinutes??n(g.content),l="PUBLISHED"===g.status?g.publishedAt?new Date(g.publishedAt):new Date:g.publishedAt?new Date(g.publishedAt):null;try{let a=await (0,b.o)(`INSERT INTO [dbo].[BlogPosts] (
         [Title], [Slug], [Excerpt], [Content], [CoverImageUrl], [CoverImageAlt],
         [Category], [Tags], [AuthorName], [AuthorUserId], [Status], [IsFeatured],
         [ReadingTimeMinutes], [MetaTitle], [MetaDescription], [MetaKeywords],
         [CanonicalUrl], [OgImageUrl], [NoIndex], [PublishedAt]
       )
       OUTPUT ${w.split(",").map(a=>`INSERTED.${a.trim()}`).join(", ")}
       VALUES (
         @title, @slug, @excerpt, @content, @coverImageUrl, @coverImageAlt,
         @category, @tags, @authorName, @authorUserId, @status, @isFeatured,
         @readingTimeMinutes, @metaTitle, @metaDescription, @metaKeywords,
         @canonicalUrl, @ogImageUrl, @noIndex, @publishedAt
       )`,[{name:"title",type:c.sql.NVarChar(200),value:g.title},{name:"slug",type:c.sql.NVarChar(200),value:j},{name:"excerpt",type:c.sql.NVarChar(500),value:g.excerpt??null},{name:"content",type:c.sql.NVarChar(c.sql.MAX),value:g.content},{name:"coverImageUrl",type:c.sql.NVarChar(500),value:g.coverImageUrl??null},{name:"coverImageAlt",type:c.sql.NVarChar(200),value:g.coverImageAlt??null},{name:"category",type:c.sql.NVarChar(100),value:g.category??null},{name:"tags",type:c.sql.NVarChar(500),value:g.tags??null},{name:"authorName",type:c.sql.NVarChar(120),value:g.authorName},{name:"authorUserId",type:c.sql.UniqueIdentifier,value:f.userId},{name:"status",type:c.sql.NVarChar(20),value:g.status},{name:"isFeatured",type:c.sql.Bit,value:g.isFeatured},{name:"readingTimeMinutes",type:c.sql.Int,value:k},{name:"metaTitle",type:c.sql.NVarChar(160),value:g.metaTitle??null},{name:"metaDescription",type:c.sql.NVarChar(320),value:g.metaDescription??null},{name:"metaKeywords",type:c.sql.NVarChar(500),value:g.metaKeywords??null},{name:"canonicalUrl",type:c.sql.NVarChar(500),value:g.canonicalUrl??null},{name:"ogImageUrl",type:c.sql.NVarChar(500),value:g.ogImageUrl??null},{name:"noIndex",type:c.sql.Bit,value:g.noIndex},{name:"publishedAt",type:c.sql.DateTime2(3),value:l}]);if(!a)throw d.a.badRequest("Failed to create blog post.");return await (0,e.X)({actorUserId:f.userId,actorRoleCode:"SUPER_ADMIN",action:"BLOG_POST_CREATED",entityType:"BlogPost",entityId:a.PostId,newValues:{title:a.Title,slug:a.Slug,status:a.Status},ipAddress:h,userAgent:i}),a}catch(a){y(a)}},"V",0,async function(a){let d=a.trim().toLowerCase();if(!d||d.length>200)return null;try{return await (0,b.o)(`SELECT ${w}
       FROM [dbo].[BlogPosts]
       WHERE [Slug] = @slug
         AND [Status] = N'PUBLISHED'
         AND [DeletedAt] IS NULL
         AND ([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())`,[{name:"slug",type:c.sql.NVarChar(200),value:d}])}catch(a){if(x(a))return null;throw a}},"X",0,async function(a){let{actor:f,postId:g,ipAddress:h,userAgent:i}=a,j=z(g);try{let a=await (0,b.o)(`UPDATE [dbo].[BlogPosts]
       SET [DeletedAt] = SYSUTCDATETIME(), [UpdatedAt] = SYSUTCDATETIME()
       OUTPUT INSERTED.[PostId], INSERTED.[Title], INSERTED.[Slug]
       WHERE [PostId] = @postId AND [DeletedAt] IS NULL`,[{name:"postId",type:c.sql.UniqueIdentifier,value:j}]);if(!a)throw d.a.notFound("Blog post not found.");await (0,e.X)({actorUserId:f.userId,actorRoleCode:"SUPER_ADMIN",action:"BLOG_POST_DELETED",entityType:"BlogPost",entityId:a.PostId,oldValues:{title:a.Title,slug:a.Slug},ipAddress:h,userAgent:i})}catch(a){y(a)}},"_",0,async function(a){try{let d=["[DeletedAt] IS NULL"],e=[];a.status&&(d.push("[Status] = @status"),e.push({name:"status",type:c.sql.NVarChar(20),value:a.status})),a.category&&(d.push("[Category] = @category"),e.push({name:"category",type:c.sql.NVarChar(100),value:a.category})),a.q&&(d.push("([Title] LIKE @search OR [Slug] LIKE @search OR [Tags] LIKE @search OR [Category] LIKE @search)"),e.push({name:"search",type:c.sql.NVarChar(200),value:`%${a.q}%`}));let f=d.join(" AND "),g=(a.page-1)*a.pageSize,[h,i,j]=await Promise.all([(0,b.O)(`SELECT ${v}
         FROM [dbo].[BlogPosts]
         WHERE ${f}
         ORDER BY [UpdatedAt] DESC
         OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,[...e,{name:"offset",type:c.sql.Int,value:g},{name:"pageSize",type:c.sql.Int,value:a.pageSize}]),(0,b.o)(`SELECT COUNT(*) AS [Total] FROM [dbo].[BlogPosts] WHERE ${f}`,e),(0,b.o)(`SELECT
           COUNT(*) AS [Total],
           SUM(CASE WHEN [Status] = N'PUBLISHED' THEN 1 ELSE 0 END) AS [Published],
           SUM(CASE WHEN [Status] = N'DRAFT' THEN 1 ELSE 0 END) AS [Drafts],
           SUM(CASE WHEN [Status] = N'ARCHIVED' THEN 1 ELSE 0 END) AS [Archived],
           ISNULL(SUM([ViewCount]), 0) AS [TotalViews]
         FROM [dbo].[BlogPosts]
         WHERE [DeletedAt] IS NULL`)]);return{items:h,total:Number(i?.Total??0),stats:{total:Number(j?.Total??0),published:Number(j?.Published??0),drafts:Number(j?.Drafts??0),archived:Number(j?.Archived??0),totalViews:Number(j?.TotalViews??0)}}}catch(a){y(a)}},"r",0,A,"s",0,async function(a){let{actor:f,postId:g,input:h,ipAddress:i,userAgent:j}=a,k=z(g),l=await A(k);if(!l)throw d.a.notFound("Blog post not found.");let m=h.title??l.Title,o=h.slug??l.Slug,p=h.content??l.Content,q=h.status??l.Status,r=h.readingTimeMinutes??(void 0!==h.content?n(p):l.ReadingTimeMinutes),s=l.PublishedAt?new Date(l.PublishedAt):null;void 0!==h.publishedAt?s=h.publishedAt?new Date(h.publishedAt):null:"PUBLISHED"!==q||s||(s=new Date);try{let a=await (0,b.o)(`UPDATE [dbo].[BlogPosts]
       SET
         [Title] = @title,
         [Slug] = @slug,
         [Excerpt] = @excerpt,
         [Content] = @content,
         [CoverImageUrl] = @coverImageUrl,
         [CoverImageAlt] = @coverImageAlt,
         [Category] = @category,
         [Tags] = @tags,
         [AuthorName] = @authorName,
         [Status] = @status,
         [IsFeatured] = @isFeatured,
         [ReadingTimeMinutes] = @readingTimeMinutes,
         [MetaTitle] = @metaTitle,
         [MetaDescription] = @metaDescription,
         [MetaKeywords] = @metaKeywords,
         [CanonicalUrl] = @canonicalUrl,
         [OgImageUrl] = @ogImageUrl,
         [NoIndex] = @noIndex,
         [PublishedAt] = @publishedAt,
         [UpdatedAt] = SYSUTCDATETIME()
       OUTPUT ${w.split(",").map(a=>`INSERTED.${a.trim()}`).join(", ")}
       WHERE [PostId] = @postId AND [DeletedAt] IS NULL`,[{name:"postId",type:c.sql.UniqueIdentifier,value:k},{name:"title",type:c.sql.NVarChar(200),value:m},{name:"slug",type:c.sql.NVarChar(200),value:o},{name:"excerpt",type:c.sql.NVarChar(500),value:void 0!==h.excerpt?h.excerpt:l.Excerpt},{name:"content",type:c.sql.NVarChar(c.sql.MAX),value:p},{name:"coverImageUrl",type:c.sql.NVarChar(500),value:void 0!==h.coverImageUrl?h.coverImageUrl:l.CoverImageUrl},{name:"coverImageAlt",type:c.sql.NVarChar(200),value:void 0!==h.coverImageAlt?h.coverImageAlt:l.CoverImageAlt},{name:"category",type:c.sql.NVarChar(100),value:void 0!==h.category?h.category:l.Category},{name:"tags",type:c.sql.NVarChar(500),value:void 0!==h.tags?h.tags:l.Tags},{name:"authorName",type:c.sql.NVarChar(120),value:h.authorName??l.AuthorName},{name:"status",type:c.sql.NVarChar(20),value:q},{name:"isFeatured",type:c.sql.Bit,value:h.isFeatured??l.IsFeatured},{name:"readingTimeMinutes",type:c.sql.Int,value:r},{name:"metaTitle",type:c.sql.NVarChar(160),value:void 0!==h.metaTitle?h.metaTitle:l.MetaTitle},{name:"metaDescription",type:c.sql.NVarChar(320),value:void 0!==h.metaDescription?h.metaDescription:l.MetaDescription},{name:"metaKeywords",type:c.sql.NVarChar(500),value:void 0!==h.metaKeywords?h.metaKeywords:l.MetaKeywords},{name:"canonicalUrl",type:c.sql.NVarChar(500),value:void 0!==h.canonicalUrl?h.canonicalUrl:l.CanonicalUrl},{name:"ogImageUrl",type:c.sql.NVarChar(500),value:void 0!==h.ogImageUrl?h.ogImageUrl:l.OgImageUrl},{name:"noIndex",type:c.sql.Bit,value:h.noIndex??l.NoIndex},{name:"publishedAt",type:c.sql.DateTime2(3),value:s}]);if(!a)throw d.a.notFound("Blog post not found.");return await (0,e.X)({actorUserId:f.userId,actorRoleCode:"SUPER_ADMIN",action:"BLOG_POST_UPDATED",entityType:"BlogPost",entityId:a.PostId,oldValues:{title:l.Title,slug:l.Slug,status:l.Status},newValues:{title:a.Title,slug:a.Slug,status:a.Status},ipAddress:i,userAgent:j}),a}catch(a){y(a)}},"t",0,async function(a){let d=Math.min(Math.max(a.limit??3,1),6);try{return await (0,b.O)(`SELECT TOP (@limit) ${v}
       FROM [dbo].[BlogPosts]
       WHERE [DeletedAt] IS NULL
         AND [Status] = N'PUBLISHED'
         AND [Slug] <> @excludeSlug
         AND ([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())
       ORDER BY
         CASE WHEN @category IS NOT NULL AND [Category] = @category THEN 0 ELSE 1 END,
         ISNULL([PublishedAt], [CreatedAt]) DESC`,[{name:"limit",type:c.sql.Int,value:d},{name:"excludeSlug",type:c.sql.NVarChar(200),value:a.excludeSlug},{name:"category",type:c.sql.NVarChar(100),value:a.category}])}catch(a){if(x(a))return[];throw a}}],12521)}];

//# sourceMappingURL=src_modules_blog_blog_service_ts_1m3-x1dovfi-l._.js.map