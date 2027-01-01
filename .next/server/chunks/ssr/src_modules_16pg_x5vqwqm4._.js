(()=>{"use strict";module.exports=[95472,a=>{a.i(7600),a.s([])},21173,a=>{var b=a.i(27221),c=a.i(26972),d=a.i(49310),e=a.i(54757),e=e,f=a.i(51570),g=e;let h=["DRAFT","PUBLISHED","ARCHIVED"];function i(a){let b=a.trim();if(!b||b.startsWith("/")&&!b.startsWith("//"))return!0;try{let a=new URL(b);return"https:"===a.protocol||"http:"===a.protocol||"mailto:"===a.protocol||"tel:"===a.protocol}catch{return!1}}let j=b.z.string().trim().max(500).refine(i,"URL must start with https://, http://, or /").optional().nullable().transform(a=>a&&a.length>0?a:null),k=a=>b.z.string().trim().max(a).optional().nullable().transform(a=>a&&a.length>0?a:null),l=b.z.string().trim().toLowerCase().min(3,"Slug must be at least 3 characters.").max(180,"Slug must be at most 180 characters.").regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/,"Slug can only contain lowercase letters, numbers, and single hyphens.");c.z.object({title:b.z.string().trim().min(3,"Title is required (min 3 characters).").max(200),slug:l.optional(),excerpt:k(500),content:b.z.string().trim().min(20,"Article content must be at least 20 characters."),coverImageUrl:j,coverImageAlt:k(200),category:k(100),tags:k(500),authorName:b.z.string().trim().min(2).max(120).optional().default("Upgrade Pharma Editorial"),status:d.z.enum(h).optional().default("DRAFT"),isFeatured:e.boolean().optional().default(!1),readingTimeMinutes:f.z.coerce.number().int().min(1).max(120).optional(),metaTitle:k(160),metaDescription:k(320),metaKeywords:k(500),canonicalUrl:j,ogImageUrl:j,noIndex:e.boolean().optional().default(!1),publishedAt:b.z.string().datetime({offset:!0}).optional().nullable().or(g.literal("").transform(()=>null))}).partial(),c.z.object({q:b.z.string().trim().max(120).optional(),status:d.z.enum(h).optional(),category:b.z.string().trim().max(100).optional(),page:f.z.coerce.number().int().min(1).default(1),pageSize:f.z.coerce.number().int().min(1).max(100).default(20)}),c.z.object({q:b.z.string().trim().max(120).optional(),category:b.z.string().trim().max(100).optional(),tag:b.z.string().trim().max(80).optional(),page:f.z.coerce.number().int().min(1).default(1),pageSize:f.z.coerce.number().int().min(1).max(50).default(12)}),a.s(["f",0,function(a){return a?a.split(",").map(a=>a.trim()).filter(Boolean):[]},"n",0,i],21173)},51521,a=>{var b=a.i(7600),c=a.i(69846),d=a.i(2137);a.i(95472),a.i(21173);let e=`
  [PostId], [Title], [Slug], [Excerpt], [CoverImageUrl], [CoverImageAlt],
  [Category], [Tags], [AuthorName], [Status], [IsFeatured], [ReadingTimeMinutes],
  [ViewCount], [MetaTitle], [MetaDescription], [MetaKeywords], [CanonicalUrl],
  [OgImageUrl], [NoIndex], [PublishedAt], [CreatedAt], [UpdatedAt]
`,f=`
  ${e}, [Content], [AuthorUserId]
`;function g(a){return 208===(a?.number??a?.originalError?.info?.number)}a.s(["A",0,async function(a){try{let d=["[DeletedAt] IS NULL","[Status] = N'PUBLISHED'","([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())"],f=[];a.category&&(d.push("[Category] = @category"),f.push({name:"category",type:c.sql.NVarChar(100),value:a.category})),a.tag&&(d.push("[Tags] LIKE @tag"),f.push({name:"tag",type:c.sql.NVarChar(120),value:`%${a.tag}%`})),a.q&&(d.push("([Title] LIKE @search OR [Excerpt] LIKE @search OR [Tags] LIKE @search OR [Category] LIKE @search)"),f.push({name:"search",type:c.sql.NVarChar(200),value:`%${a.q}%`}));let g=d.join(" AND "),h=(a.page-1)*a.pageSize,[i,j,k]=await Promise.all([(0,b.O)(`SELECT ${e}
         FROM [dbo].[BlogPosts]
         WHERE ${g}
         ORDER BY [IsFeatured] DESC, ISNULL([PublishedAt], [CreatedAt]) DESC
         OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`,[...f,{name:"offset",type:c.sql.Int,value:h},{name:"pageSize",type:c.sql.Int,value:a.pageSize}]),(0,b.o)(`SELECT COUNT(*) AS [Total] FROM [dbo].[BlogPosts] WHERE ${g}`,f),(0,b.O)(`SELECT [Category], COUNT(*) AS [PostCount]
         FROM [dbo].[BlogPosts]
         WHERE [DeletedAt] IS NULL
           AND [Status] = N'PUBLISHED'
           AND [Category] IS NOT NULL
           AND LTRIM(RTRIM([Category])) <> N''
         GROUP BY [Category]
         ORDER BY [PostCount] DESC, [Category] ASC`)]);return{items:i,total:Number(j?.Total??0),categories:k,tableMissing:!1}}catch(a){if(g(a))return{items:[],total:0,categories:[],tableMissing:!0};throw a}},"K",0,async function(a){try{await (0,b.N)(`UPDATE [dbo].[BlogPosts]
       SET [ViewCount] = [ViewCount] + 1
       WHERE [PostId] = @postId AND [DeletedAt] IS NULL`,[{name:"postId",type:c.sql.UniqueIdentifier,value:a}])}catch{}},"V",0,async function(a){let d=a.trim().toLowerCase();if(!d||d.length>200)return null;try{return await (0,b.o)(`SELECT ${f}
       FROM [dbo].[BlogPosts]
       WHERE [Slug] = @slug
         AND [Status] = N'PUBLISHED'
         AND [DeletedAt] IS NULL
         AND ([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())`,[{name:"slug",type:c.sql.NVarChar(200),value:d}])}catch(a){if(g(a))return null;throw a}},"r",0,async function(a){let e=function(a){let b=a.trim();if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b))throw d.f.badRequest("Invalid blog post ID.");return b}(a);try{return await (0,b.o)(`SELECT ${f}
       FROM [dbo].[BlogPosts]
       WHERE [PostId] = @postId AND [DeletedAt] IS NULL`,[{name:"postId",type:c.sql.UniqueIdentifier,value:e}])}catch(b){if(g(b))throw d.f.badRequest("Blog table (dbo.BlogPosts) is not created yet. Run database/11_create_blog_tables.sql on MedStorePlatformDb first.");let a=b?.number??b?.originalError?.info?.number;if(2627===a||2601===a)throw d.f.conflict("A blog post with this URL slug already exists.",{slug:["Choose a different unique slug."]});throw b}},"t",0,async function(a){let d=Math.min(Math.max(a.limit??3,1),6);try{return await (0,b.O)(`SELECT TOP (@limit) ${e}
       FROM [dbo].[BlogPosts]
       WHERE [DeletedAt] IS NULL
         AND [Status] = N'PUBLISHED'
         AND [Slug] <> @excludeSlug
         AND ([PublishedAt] IS NULL OR [PublishedAt] <= SYSUTCDATETIME())
       ORDER BY
         CASE WHEN @category IS NOT NULL AND [Category] = @category THEN 0 ELSE 1 END,
         ISNULL([PublishedAt], [CreatedAt]) DESC`,[{name:"limit",type:c.sql.Int,value:d},{name:"excludeSlug",type:c.sql.NVarChar(200),value:a.excludeSlug},{name:"category",type:c.sql.NVarChar(100),value:a.category}])}catch(a){if(g(a))return[];throw a}}])}];})()

//# sourceMappingURL=src_modules_16pg_x5vqwqm4._.js.map