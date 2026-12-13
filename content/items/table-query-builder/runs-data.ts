/** 240 seeded runs for the Table Query Builder preview: id|task|agent|model|status|calls|duration ms|cost USD|started (local, fixed). */
const RAW = `
1|Compare pricing|Writer|Atlas 5|Done|104|133000|0.85|2026-11-23T03:07
2|Fix checkout bug|Release lead|Atlas Max 5|Done|71|11900|1.26|2026-11-16T18:41
3|Sync CRM|Analyst|Atlas Mini 5|Done|37|68000|0.04|2026-11-17T02:08
4|Compare pricing|Writer|Lumen 2 Pro|Running|12|174000|2.34|2026-11-26T19:27
5|Digest feedback|Release lead|Lumen 2 Pro|Done|21|440000|3.03|2026-11-15T20:46
6|Triage tickets|Coder|Nova 5|Done|115|1500|1.17|2026-11-17T17:53
7|Ship v3.2|Analyst|Nova 5|Running|103|256000|1.61|2026-11-15T17:10
8|Sync CRM|Coder|Atlas 5|Done|100|125000|0.15|2026-11-20T11:04
9|Compare pricing|Writer|Atlas Max 5|Running|67|585000|0.36|2026-11-16T05:34
10|Sync CRM|Writer|Lumen 2 Pro|Running|61|149000|0.65|2026-11-19T02:26
11|Ship v3.2|Researcher|Atlas Mini 5|Needs you|83|193000|0.95|2026-11-20T07:21
12|Sync CRM|Coder|Atlas 5|Failed|105|177000|0.80|2026-11-20T23:41
13|Compare pricing|Researcher|Atlas Max 5|Running|36|380000|1.02|2026-11-20T04:07
14|Rotate keys|Coder|Nova 5|Done|30|172000|0.53|2026-11-22T20:29
15|Triage tickets|Analyst|Atlas Mini 5|Running|98|100000|1.11|2026-11-21T20:11
16|Compare pricing|Analyst|Atlas 5|Done|62|83000|1.45|2026-11-15T09:35
17|Digest feedback|Coder|Atlas Max 5|Done|38|143000|2.54|2026-11-19T21:13
18|Triage tickets|Release lead|Atlas Mini 5|Failed|94|180000|0.06|2026-11-26T22:55
19|Rotate keys|Support|Lumen 2 Pro|Done|21|451000|0.70|2026-11-20T12:00
20|Fix checkout bug|Analyst|Nova 5|Needs you|38|480000|0.16|2026-11-26T01:39
21|Sync CRM|Release lead|Lumen 2 Pro|Done|44|55300|0.67|2026-11-19T07:29
22|Draft changelog|Analyst|Lumen 2 Pro|Done|68|74000|2.82|2026-11-24T03:10
23|Digest feedback|Release lead|Atlas 5|Failed|102|59600|0.52|2026-11-25T21:51
24|Sync CRM|Release lead|Lumen 2 Pro|Running|115|258000|1.31|2026-11-17T19:33
25|Digest feedback|Support|Atlas Max 5|Needs you|3|388000|1.29|2026-11-16T03:42
26|Compare pricing|Researcher|Atlas Mini 5|Done|62|76000|1.21|2026-11-24T06:20
27|Rotate keys|Researcher|Atlas 5|Needs you|49|188000|1.30|2026-11-23T04:39
28|Triage tickets|Writer|Atlas Max 5|Needs you|74|242000|0.27|2026-11-25T14:53
29|Fix checkout bug|Researcher|Atlas Mini 5|Failed|83|140000|0.03|2026-11-13T19:59
30|Compare pricing|Release lead|Lumen 2 Pro|Failed|69|387000|0.20|2026-11-16T16:16
31|Digest feedback|Coder|Atlas 5|Needs you|75|213000|1.15|2026-11-22T23:41
32|Triage tickets|Release lead|Atlas Max 5|Done|76|159000|1.68|2026-11-20T14:20
33|Ship v3.2|Researcher|Atlas Mini 5|Done|59|198000|1.36|2026-11-16T17:19
34|Rotate keys|Researcher|Atlas 5|Needs you|29|35500|0.08|2026-11-15T23:14
35|Triage tickets|Writer|Nova 5|Done|112|111000|0.11|2026-11-26T03:58
36|Digest feedback|Coder|Atlas Max 5|Running|103|451000|0.97|2026-11-16T13:26
37|Compare pricing|Researcher|Atlas Mini 5|Done|1|288000|0.36|2026-11-23T02:24
38|Digest feedback|Researcher|Lumen 2 Pro|Done|93|197000|2.44|2026-11-23T07:25
39|Ship v3.2|Analyst|Atlas 5|Done|106|420000|0.09|2026-11-13T23:08
40|Sync CRM|Coder|Lumen 2 Pro|Done|52|170000|2.07|2026-11-21T20:03
41|Fix checkout bug|Support|Atlas Max 5|Failed|112|30700|0.32|2026-11-21T07:21
42|Compare pricing|Researcher|Nova 5|Running|52|441000|1.89|2026-11-23T07:56
43|Sync CRM|Coder|Atlas Mini 5|Failed|110|68000|0.38|2026-11-22T02:17
44|Triage tickets|Analyst|Nova 5|Needs you|116|30500|0.03|2026-11-21T15:59
45|Draft changelog|Researcher|Atlas 5|Needs you|47|37600|0.98|2026-11-16T11:56
46|Digest feedback|Writer|Atlas Max 5|Done|112|391000|0.63|2026-11-17T17:23
47|Ship v3.2|Support|Nova 5|Done|78|55100|3.49|2026-11-22T19:12
48|Draft changelog|Researcher|Atlas Mini 5|Needs you|72|44100|2.73|2026-11-24T07:07
49|Draft changelog|Release lead|Atlas 5|Needs you|53|432000|0.51|2026-11-20T15:05
50|Triage tickets|Coder|Atlas Max 5|Done|39|50400|0.86|2026-11-24T13:39
51|Rotate keys|Researcher|Atlas Mini 5|Running|22|239000|0.61|2026-11-23T03:00
52|Draft changelog|Writer|Atlas 5|Failed|7|262000|0.42|2026-11-18T19:17
53|Rotate keys|Release lead|Atlas Max 5|Failed|105|337000|0.43|2026-11-24T14:36
54|Draft changelog|Support|Atlas Mini 5|Done|74|172000|2.49|2026-11-16T10:04
55|Digest feedback|Researcher|Atlas 5|Done|80|123000|2.04|2026-11-22T07:16
56|Fix checkout bug|Release lead|Atlas Max 5|Done|80|2300|3.67|2026-11-18T01:04
57|Ship v3.2|Analyst|Atlas Mini 5|Done|19|173000|1.25|2026-11-20T01:43
58|Digest feedback|Release lead|Lumen 2 Pro|Done|107|183000|0.13|2026-11-26T13:48
59|Ship v3.2|Coder|Nova 5|Done|72|216000|1.43|2026-11-17T17:57
60|Digest feedback|Release lead|Atlas 5|Running|11|309000|0.70|2026-11-13T18:44
61|Triage tickets|Writer|Nova 5|Done|82|65000|0.63|2026-11-13T08:49
62|Digest feedback|Release lead|Atlas Max 5|Needs you|100|268000|0.13|2026-11-24T18:28
63|Triage tickets|Release lead|Lumen 2 Pro|Done|92|16600|0.40|2026-11-18T07:37
64|Sync CRM|Support|Nova 5|Done|104|140000|0.91|2026-11-18T05:17
65|Ship v3.2|Researcher|Atlas Mini 5|Done|72|136000|3.71|2026-11-21T12:05
66|Compare pricing|Release lead|Atlas 5|Failed|26|26900|0.17|2026-11-21T02:43
67|Digest feedback|Writer|Atlas Max 5|Failed|31|353000|0.17|2026-11-19T09:40
68|Fix checkout bug|Writer|Atlas Mini 5|Done|101|198000|0.70|2026-11-15T03:57
69|Triage tickets|Coder|Atlas 5|Failed|68|358000|0.06|2026-11-17T02:16
70|Triage tickets|Release lead|Nova 5|Done|1|15300|2.31|2026-11-26T13:36
71|Digest feedback|Writer|Atlas Max 5|Done|58|15000|2.27|2026-11-22T04:44
72|Sync CRM|Release lead|Atlas Mini 5|Done|84|24700|0.15|2026-11-16T23:04
73|Draft changelog|Writer|Nova 5|Done|19|60000|1.29|2026-11-15T15:55
74|Ship v3.2|Researcher|Nova 5|Done|89|195000|1.07|2026-11-19T01:28
75|Sync CRM|Researcher|Atlas 5|Done|97|412000|1.24|2026-11-24T17:44
76|Compare pricing|Coder|Atlas Max 5|Done|9|124000|1.10|2026-11-16T21:24
77|Rotate keys|Coder|Atlas Mini 5|Done|103|146000|0.85|2026-11-18T03:15
78|Sync CRM|Coder|Atlas 5|Done|32|11000|1.47|2026-11-15T02:47
79|Rotate keys|Release lead|Nova 5|Running|18|214000|0.54|2026-11-24T18:33
80|Triage tickets|Analyst|Lumen 2 Pro|Needs you|14|157000|1.72|2026-11-22T05:40
81|Rotate keys|Release lead|Atlas Max 5|Done|68|438000|0.51|2026-11-22T07:58
82|Sync CRM|Writer|Atlas Mini 5|Failed|87|366000|0.06|2026-11-15T20:25
83|Rotate keys|Release lead|Lumen 2 Pro|Needs you|93|48500|0.14|2026-11-13T20:43
84|Digest feedback|Writer|Lumen 2 Pro|Needs you|80|19900|0.34|2026-11-19T04:27
85|Draft changelog|Support|Atlas 5|Done|96|405000|0.74|2026-11-20T04:01
86|Ship v3.2|Support|Atlas Max 5|Failed|87|186000|1.57|2026-11-20T03:00
87|Fix checkout bug|Coder|Atlas Mini 5|Running|26|184000|2.46|2026-11-18T17:54
88|Fix checkout bug|Coder|Atlas 5|Done|88|203000|1.12|2026-11-26T08:51
89|Fix checkout bug|Analyst|Nova 5|Running|45|89000|2.58|2026-11-26T20:46
90|Digest feedback|Researcher|Atlas Max 5|Done|4|72000|0.04|2026-11-13T23:47
91|Draft changelog|Release lead|Nova 5|Running|25|163000|0.53|2026-11-18T07:49
92|Compare pricing|Researcher|Atlas Mini 5|Failed|95|38400|0.73|2026-11-13T08:11
93|Sync CRM|Researcher|Atlas 5|Failed|38|77000|0.17|2026-11-24T14:52
94|Sync CRM|Analyst|Nova 5|Needs you|32|36100|0.25|2026-11-15T16:47
95|Fix checkout bug|Coder|Atlas Max 5|Running|29|155000|0.89|2026-11-20T07:15
96|Compare pricing|Researcher|Lumen 2 Pro|Done|56|78000|1.98|2026-11-19T23:45
97|Triage tickets|Researcher|Atlas Mini 5|Done|48|17800|0.79|2026-11-25T02:12
98|Digest feedback|Release lead|Atlas 5|Needs you|60|6200|0.15|2026-11-26T01:07
99|Rotate keys|Support|Atlas Max 5|Running|68|13000|0.34|2026-11-23T00:25
100|Sync CRM|Coder|Atlas Mini 5|Running|95|40900|3.58|2026-11-17T14:46
101|Draft changelog|Analyst|Atlas 5|Failed|91|74000|0.50|2026-11-15T02:14
102|Fix checkout bug|Writer|Atlas Max 5|Running|41|241000|0.00|2026-11-27T01:44
103|Draft changelog|Writer|Lumen 2 Pro|Done|10|76000|0.38|2026-11-26T00:44
104|Rotate keys|Support|Atlas Mini 5|Needs you|110|130000|0.78|2026-11-23T09:27
105|Rotate keys|Release lead|Atlas 5|Done|36|201000|1.67|2026-11-23T14:55
106|Triage tickets|Analyst|Atlas Max 5|Done|10|19300|1.35|2026-11-22T18:27
107|Sync CRM|Writer|Atlas Mini 5|Running|26|170000|1.76|2026-11-22T01:28
108|Compare pricing|Coder|Atlas 5|Done|81|17300|0.02|2026-11-22T08:57
109|Fix checkout bug|Researcher|Atlas Max 5|Needs you|70|203000|1.20|2026-11-16T20:54
110|Fix checkout bug|Support|Atlas Mini 5|Done|55|370000|1.12|2026-11-17T07:52
111|Fix checkout bug|Release lead|Atlas 5|Done|110|477000|3.02|2026-11-23T13:06
112|Draft changelog|Release lead|Nova 5|Running|42|23000|1.13|2026-11-14T01:32
113|Draft changelog|Release lead|Lumen 2 Pro|Done|13|52700|0.22|2026-11-16T02:55
114|Draft changelog|Support|Lumen 2 Pro|Done|31|28200|1.91|2026-11-23T10:26
115|Rotate keys|Coder|Lumen 2 Pro|Done|44|23100|0.50|2026-11-22T11:32
116|Compare pricing|Researcher|Nova 5|Done|94|465000|1.43|2026-11-23T00:02
117|Sync CRM|Coder|Atlas Max 5|Needs you|9|49700|2.76|2026-11-25T12:40
118|Ship v3.2|Coder|Nova 5|Running|93|192000|1.17|2026-11-21T16:20
119|Compare pricing|Writer|Lumen 2 Pro|Done|28|18000|0.80|2026-11-18T22:22
120|Fix checkout bug|Analyst|Lumen 2 Pro|Done|82|117000|1.16|2026-11-17T19:00
121|Fix checkout bug|Analyst|Lumen 2 Pro|Running|47|302000|0.49|2026-11-13T23:27
122|Sync CRM|Writer|Atlas Mini 5|Failed|65|331000|0.27|2026-11-20T06:10
123|Triage tickets|Analyst|Atlas 5|Needs you|61|55900|0.26|2026-11-20T16:59
124|Digest feedback|Release lead|Nova 5|Needs you|24|148000|0.30|2026-11-23T01:54
125|Compare pricing|Researcher|Atlas Max 5|Done|113|187000|0.91|2026-11-16T12:52
126|Ship v3.2|Support|Atlas Mini 5|Done|32|383000|0.02|2026-11-16T04:48
127|Fix checkout bug|Support|Atlas 5|Running|117|60000|0.08|2026-11-25T02:56
128|Fix checkout bug|Release lead|Atlas Max 5|Needs you|102|24900|0.09|2026-11-20T01:03
129|Fix checkout bug|Writer|Atlas Mini 5|Done|114|190000|0.08|2026-11-13T20:08
130|Draft changelog|Support|Nova 5|Done|109|206000|0.62|2026-11-20T00:23
131|Triage tickets|Analyst|Atlas 5|Done|38|55700|0.06|2026-11-18T22:29
132|Ship v3.2|Support|Atlas Max 5|Needs you|92|449000|0.46|2026-11-24T00:34
133|Draft changelog|Analyst|Atlas Mini 5|Failed|107|66000|0.32|2026-11-16T09:50
134|Digest feedback|Coder|Nova 5|Done|92|236000|0.74|2026-11-24T11:38
135|Draft changelog|Writer|Atlas 5|Done|53|371000|0.53|2026-11-20T23:08
136|Rotate keys|Release lead|Atlas Max 5|Needs you|87|3100|0.67|2026-11-26T18:19
137|Fix checkout bug|Support|Atlas Mini 5|Running|27|73000|1.24|2026-11-15T03:59
138|Digest feedback|Analyst|Atlas 5|Done|110|54700|0.12|2026-11-17T22:23
139|Ship v3.2|Researcher|Lumen 2 Pro|Done|117|18000|0.06|2026-11-22T18:19
140|Fix checkout bug|Release lead|Atlas Max 5|Failed|64|130000|0.33|2026-11-17T09:19
141|Fix checkout bug|Writer|Atlas Mini 5|Done|8|26600|1.56|2026-11-22T03:45
142|Ship v3.2|Writer|Lumen 2 Pro|Running|55|65000|1.94|2026-11-26T11:37
143|Ship v3.2|Support|Atlas 5|Done|51|44200|1.54|2026-11-26T15:38
144|Sync CRM|Support|Nova 5|Done|44|128000|0.76|2026-11-24T14:19
145|Rotate keys|Coder|Lumen 2 Pro|Done|73|149000|0.73|2026-11-16T13:47
146|Compare pricing|Researcher|Lumen 2 Pro|Done|116|5100|0.50|2026-11-23T01:24
147|Digest feedback|Support|Nova 5|Done|14|800|0.13|2026-11-15T22:37
148|Draft changelog|Release lead|Atlas Max 5|Done|79|371000|1.47|2026-11-26T23:26
149|Triage tickets|Analyst|Lumen 2 Pro|Done|5|36400|1.07|2026-11-17T07:42
150|Compare pricing|Researcher|Lumen 2 Pro|Failed|23|110000|0.69|2026-11-15T07:35
151|Sync CRM|Release lead|Atlas Mini 5|Needs you|95|21500|0.38|2026-11-21T06:28
152|Digest feedback|Support|Lumen 2 Pro|Done|20|86000|2.60|2026-11-26T19:35
153|Digest feedback|Researcher|Atlas 5|Running|102|78000|2.75|2026-11-19T02:03
154|Digest feedback|Writer|Atlas Max 5|Failed|98|18400|0.29|2026-11-21T22:02
155|Triage tickets|Researcher|Atlas Mini 5|Needs you|47|515000|0.82|2026-11-25T07:35
156|Draft changelog|Coder|Lumen 2 Pro|Done|86|900|0.02|2026-11-20T02:45
157|Sync CRM|Coder|Lumen 2 Pro|Done|111|50500|2.87|2026-11-25T20:54
158|Digest feedback|Writer|Atlas 5|Done|85|39300|0.35|2026-11-19T03:25
159|Rotate keys|Researcher|Lumen 2 Pro|Running|58|341000|1.81|2026-11-13T21:28
160|Ship v3.2|Writer|Atlas Max 5|Done|47|514000|0.07|2026-11-25T12:24
161|Draft changelog|Researcher|Nova 5|Done|103|2700|1.15|2026-11-14T13:07
162|Rotate keys|Analyst|Atlas Mini 5|Failed|90|49400|2.65|2026-11-26T21:57
163|Fix checkout bug|Support|Nova 5|Done|88|196000|1.36|2026-11-16T22:07
164|Draft changelog|Coder|Atlas 5|Done|93|168000|0.72|2026-11-14T02:49
165|Fix checkout bug|Release lead|Atlas Max 5|Running|96|51600|0.39|2026-11-24T03:27
166|Ship v3.2|Release lead|Atlas Mini 5|Done|36|32500|0.59|2026-11-17T10:07
167|Triage tickets|Researcher|Atlas 5|Done|25|166000|0.09|2026-11-16T04:23
168|Ship v3.2|Support|Lumen 2 Pro|Done|68|82000|0.43|2026-11-24T17:07
169|Compare pricing|Writer|Atlas Max 5|Done|99|415000|3.30|2026-11-15T10:38
170|Rotate keys|Release lead|Atlas Mini 5|Done|9|8600|1.32|2026-11-14T08:27
171|Triage tickets|Support|Atlas 5|Done|109|348000|1.37|2026-11-17T05:37
172|Sync CRM|Release lead|Atlas Max 5|Done|109|232000|0.94|2026-11-19T14:12
173|Fix checkout bug|Researcher|Atlas Mini 5|Done|118|257000|0.75|2026-11-20T09:18
174|Ship v3.2|Writer|Atlas 5|Running|60|19100|0.23|2026-11-21T22:32
175|Rotate keys|Support|Atlas Max 5|Running|89|163000|3.21|2026-11-23T15:11
176|Fix checkout bug|Release lead|Atlas Mini 5|Done|87|456000|1.61|2026-11-17T00:44
177|Triage tickets|Release lead|Atlas 5|Running|80|256000|1.31|2026-11-26T08:40
178|Sync CRM|Analyst|Atlas Max 5|Needs you|55|305000|0.64|2026-11-23T11:56
179|Sync CRM|Support|Atlas Mini 5|Done|55|373000|0.77|2026-11-25T14:40
180|Compare pricing|Coder|Atlas 5|Done|57|86000|0.27|2026-11-26T00:00
181|Sync CRM|Researcher|Lumen 2 Pro|Running|24|73000|0.86|2026-11-25T09:29
182|Draft changelog|Coder|Atlas Max 5|Done|98|47600|0.84|2026-11-24T02:07
183|Draft changelog|Analyst|Lumen 2 Pro|Done|66|341000|0.29|2026-11-22T00:19
184|Triage tickets|Writer|Atlas Mini 5|Needs you|73|12900|0.47|2026-11-13T03:55
185|Sync CRM|Support|Atlas 5|Running|110|147000|2.29|2026-11-21T13:43
186|Digest feedback|Writer|Nova 5|Done|86|11300|0.21|2026-11-20T09:54
187|Triage tickets|Analyst|Atlas Max 5|Running|76|117000|0.99|2026-11-20T21:38
188|Fix checkout bug|Support|Atlas Mini 5|Done|31|371000|0.21|2026-11-18T21:06
189|Ship v3.2|Support|Atlas 5|Running|63|68000|0.87|2026-11-26T10:12
190|Ship v3.2|Writer|Lumen 2 Pro|Done|74|249000|2.34|2026-11-18T14:09
191|Digest feedback|Analyst|Nova 5|Failed|82|23400|0.36|2026-11-19T12:10
192|Rotate keys|Researcher|Atlas Max 5|Done|28|152000|0.34|2026-11-13T09:13
193|Triage tickets|Coder|Atlas Mini 5|Needs you|117|114000|0.03|2026-11-19T11:54
194|Ship v3.2|Researcher|Atlas 5|Failed|37|77000|1.68|2026-11-13T04:45
195|Triage tickets|Support|Atlas Max 5|Running|4|23300|0.15|2026-11-21T14:06
196|Digest feedback|Researcher|Lumen 2 Pro|Failed|106|900|1.24|2026-11-15T07:25
197|Rotate keys|Support|Nova 5|Running|66|12000|2.01|2026-11-19T10:01
198|Digest feedback|Writer|Atlas Mini 5|Done|92|327000|0.10|2026-11-21T06:46
199|Triage tickets|Analyst|Atlas 5|Needs you|30|19100|0.80|2026-11-22T12:37
200|Draft changelog|Writer|Atlas Max 5|Failed|91|11000|0.49|2026-11-21T16:29
201|Draft changelog|Release lead|Atlas Mini 5|Done|14|325000|1.19|2026-11-17T14:34
202|Rotate keys|Release lead|Nova 5|Done|80|3600|2.05|2026-11-16T03:44
203|Sync CRM|Researcher|Lumen 2 Pro|Needs you|32|173000|0.19|2026-11-26T21:22
204|Fix checkout bug|Analyst|Lumen 2 Pro|Done|120|460000|1.11|2026-11-15T21:55
205|Triage tickets|Writer|Lumen 2 Pro|Done|71|297000|0.19|2026-11-21T17:36
206|Sync CRM|Support|Nova 5|Done|22|84000|0.01|2026-11-24T11:27
207|Digest feedback|Support|Nova 5|Running|26|21500|0.24|2026-11-18T23:45
208|Digest feedback|Researcher|Atlas 5|Done|69|157000|1.21|2026-11-26T04:59
209|Ship v3.2|Researcher|Nova 5|Failed|76|188000|2.73|2026-11-24T05:08
210|Ship v3.2|Researcher|Atlas Max 5|Done|67|191000|0.97|2026-11-13T11:16
211|Ship v3.2|Analyst|Atlas Mini 5|Failed|71|17000|0.13|2026-11-19T04:12
212|Ship v3.2|Researcher|Nova 5|Running|36|6200|0.34|2026-11-23T15:30
213|Digest feedback|Researcher|Atlas 5|Done|15|306000|0.33|2026-11-24T10:04
214|Compare pricing|Support|Atlas Max 5|Done|42|53600|0.35|2026-11-25T13:35
215|Sync CRM|Writer|Atlas Mini 5|Done|5|144000|0.15|2026-11-16T04:32
216|Digest feedback|Analyst|Lumen 2 Pro|Done|64|59800|0.97|2026-11-17T08:38
217|Rotate keys|Analyst|Atlas 5|Running|61|260000|0.61|2026-11-14T23:58
218|Triage tickets|Release lead|Nova 5|Done|55|12800|1.25|2026-11-16T00:51
219|Compare pricing|Writer|Atlas Max 5|Failed|62|90000|0.49|2026-11-17T23:48
220|Fix checkout bug|Researcher|Atlas Mini 5|Needs you|18|17500|2.88|2026-11-22T13:54
221|Draft changelog|Analyst|Atlas 5|Failed|97|29400|0.16|2026-11-20T07:17
222|Sync CRM|Support|Atlas Max 5|Needs you|14|222000|0.01|2026-11-26T00:48
223|Sync CRM|Support|Atlas Mini 5|Running|109|110000|1.83|2026-11-23T04:31
224|Fix checkout bug|Support|Atlas 5|Done|13|127000|0.46|2026-11-23T05:56
225|Digest feedback|Release lead|Lumen 2 Pro|Done|43|233000|0.22|2026-11-25T01:00
226|Rotate keys|Release lead|Atlas Max 5|Needs you|99|381000|0.23|2026-11-26T00:23
227|Ship v3.2|Researcher|Atlas Mini 5|Needs you|106|134000|0.51|2026-11-24T21:38
228|Draft changelog|Release lead|Atlas 5|Done|74|481000|0.71|2026-11-24T06:20
229|Sync CRM|Coder|Atlas Max 5|Done|66|552000|2.03|2026-11-13T19:11
230|Triage tickets|Researcher|Atlas Mini 5|Running|37|394000|1.96|2026-11-19T04:38
231|Triage tickets|Coder|Nova 5|Failed|23|27000|0.28|2026-11-24T23:51
232|Digest feedback|Release lead|Atlas 5|Done|104|11300|1.46|2026-11-22T10:30
233|Digest feedback|Support|Lumen 2 Pro|Done|30|195000|0.90|2026-11-17T02:51
234|Ship v3.2|Researcher|Lumen 2 Pro|Running|110|141000|0.07|2026-11-26T06:07
235|Draft changelog|Coder|Lumen 2 Pro|Needs you|14|199000|2.29|2026-11-22T14:59
236|Sync CRM|Researcher|Atlas Max 5|Done|93|79000|0.47|2026-11-18T03:32
237|Triage tickets|Support|Atlas Mini 5|Done|71|407000|0.13|2026-11-18T13:52
238|Draft changelog|Researcher|Atlas 5|Failed|77|136000|0.19|2026-11-17T06:31
239|Triage tickets|Release lead|Atlas Max 5|Done|63|23700|1.80|2026-11-23T14:34
240|Compare pricing|Coder|Atlas Mini 5|Done|49|296000|0.18|2026-11-14T10:03
`;

export type RunStatus = "Running" | "Done" | "Failed" | "Needs you" | "Cancelled";

export interface Run {
  id: string;
  task: string;
  agent: string;
  model: string;
  status: RunStatus;
  calls: number;
  durationMs: number;
  cost: number;
  /** "2026-11-22T13:54", read as written. */
  started: string;
}

export const RUNS: Run[] = RAW.trim()
  .split("\n")
  .map((line) => {
    const [n, task, agent, model, status, calls, ms, cost, started] = line.split("|");
    return { id: `run-${n.padStart(4, "0")}`, task, agent, model, status: status as RunStatus, calls: Number(calls), durationMs: Number(ms), cost: Number(cost), started };
  });
