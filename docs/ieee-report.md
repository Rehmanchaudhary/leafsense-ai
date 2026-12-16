# Intelligent Crop Health and Robotic Scouting Platform: On-Device Leaf Disease Detection with a Full-Stack Web Application

Abdul Rehman (SAP ID 70177702)
Department of Intelligent Systems, Faculty of Information Technology
University of Lahore, Lahore, Pakistan

## Abstract

Crop disease causes major yield losses for smallholder farmers, while expert
diagnosis is often unavailable in time. This paper presents a full-stack AI
product that detects leaf disease from a photograph using a custom-trained
model running on the user's device, provides verified treatment guidance in
English and Roman Urdu, and visualizes infection spread through a simulated
greenhouse drone and rover scout. The classifier combines frozen MobileNetV2
features with a multilayer perceptron head trained on the PlantVillage
dataset (38 classes, 14 species) and is shipped as a 2.95 MB static-int8
ONNX model for in-browser inference. On the full held-out test set of
10,948 images it achieves 95.35% accuracy (macro F1 0.9441, top-5 99.85%).
Low-confidence and non-leaf inputs are rejected rather than guessed.
Authentication and PostgreSQL storage are provided through Supabase with
row-level security; live weather drives a transparent outbreak-risk score;
and an automation centre routes alerts through webhook, email and WhatsApp
channels. Limitations, including pending real-field validation, are stated
explicitly.

**Keywords:** crop disease detection, MobileNetV2, ONNX, on-device
inference, full-stack web application, agricultural robotics simulation

## I. Introduction

Plant diseases reduce global crop production substantially every year, and
early identification is the cheapest point of intervention. In Pakistan,
many farmers rely on visual inspection or delayed advice from input dealers,
which leads to late or incorrect treatment. Smartphone-based diagnosis can
close this gap only if it works on low-end devices, tolerates poor
connectivity, speaks the farmer's language, and knows when to say "I am not
sure."

This project was developed for the Introduction to Artificial Intelligence
course with the requirement of a complete AI product: a full-stack Node.js
web application with authentication, a PostgreSQL database, a self-trained
model exposed through an API, and an LLM-assisted explanation layer,
deployed live. The resulting platform combines four parts: (1) on-device
leaf disease detection, (2) a verified treatment knowledge base with
bilingual chatbot and voice assistant, (3) account-based history, weather
and outbreak-risk scoring with automation, and (4) a simulated robotic
scouting system that demonstrates how aerial and ground robots would map
infection in a greenhouse.

## II. Related Work

Deep convolutional networks have repeatedly shown high accuracy on
PlantVillage-style leaf classification, with transfer learning from ImageNet
being the standard approach for small datasets [1], [2]. MobileNetV2 [3] is
designed for efficient on-device inference through inverted residuals and
linear bottlenecks, making it suitable for browser deployment after
quantization. However, studies also show a large accuracy drop when models
trained on controlled-background images are applied to field photographs
[4]; this work therefore reports controlled-benchmark metrics with explicit
caveats and rejection mechanisms instead of claiming field performance.
Commercial plant-diagnosis applications exist, but typically require
connectivity and subscriptions; the present system emphasizes offline
inference, Roman Urdu accessibility and scientific transparency through a
public model card following Mitchell et al. [5] and datasheet practice [6].

## III. Methodology

### A. Dataset and Split

The PlantVillage dataset (CC0-1.0) contains 54,304 leaf images across 38
crop-disease classes and 14 species, photographed against controlled
backgrounds [1]. A leaf-grouped split was used so that images of the same
leaf cannot appear in both training and test partitions, preventing a common
source of leakage. The held-out test partition contains 10,948 images.

### B. Model

Frozen ImageNet-pretrained MobileNetV2 features feed an MLP head with 256
hidden units. The head was selected on a validation holdout (97.16% versus
96.15% for logistic regression). The trained model was exported to ONNX and
quantized with static int8 quantization (QDQ), reducing it to 2,951,680
bytes with a 0.49 percentage-point accuracy cost; dynamic quantization was
rejected after a 1.91 point drop. Input is a 224x224 ImageNet-normalized RGB
image; output is 38 logits.

### C. Inference and Rejection

Inference runs in the browser with ONNX Runtime Web (self-hosted WASM), so
diagnosis works offline after first load; the same model is exposed through
a backend endpoint, POST /api/diagnose, for server verification. A result is
accepted only if the top confidence is at least 0.7 and the prediction
passes an entropy/margin out-of-distribution guardrail; a photo-quality gate
blocks images with under 15% green-leaf coverage. Rejected inputs return
retake guidance rather than a guessed label.

### D. System Architecture

The application follows the flow: authentication, image input, own model
API, knowledge-base/LLM explanation, and outputs (diagnosis, treatment,
reports, alerts). The frontend is Next.js/React with shadcn/ui components;
the backend is Node.js API routes on Vercel; Supabase provides Auth and
PostgreSQL with row-level security so each user accesses only their own
scans and fields. Treatment content comes from a verified knowledge base
covering all 38 classes; an optional LLM only rephrases verified answers at
temperature 0 and is blocked from generating dosage or diagnoses. Live
weather from Open-Meteo feeds a transparent outbreak-risk score (weather 60
points, scan history 40 points). The automation centre triages scan alerts
and routes them to an n8n webhook (SSRF-guarded, idempotent), email report
or WhatsApp share.

### E. Robotic Scout Simulation

A Three.js greenhouse simulation pairs an autonomous drone (lawnmower
coverage path, battery return-to-charge state machine: Survey, Inspect,
Return, Charge, Resume) with a rover scout (serpentine row traversal,
autonomous or manual drive). Flagged plants carry held-out test leaf images
that the same on-device model classifies live on capture, closing the loop
from sensing to diagnosis to a scout report. All telemetry is labelled
simulated; no physical robot is connected.

## IV. Results

On the full held-out test set the shipped int8 model correctly classified
10,439 of 10,948 images: accuracy 95.35% (Wilson 95% CI 94.94-95.73%),
macro precision 0.9365, macro recall 0.9539, macro F1 0.9441 and top-5
accuracy 99.85%. At the shipped 0.7 confidence threshold, coverage is 94.9%
and accuracy on accepted predictions rises to 97.41%, rejecting 240 of 509
errors. The weakest classes are Potato Healthy (F1 0.740, small support),
Tomato Early Blight (0.746) and Corn Gray Leaf Spot (0.830); the largest
confusion is Tomato Bacterial Spot predicted as Early Blight (29 cases).
For out-of-distribution behaviour, 95.0% of 500 CIFAR-10 object images and
96.0% of synthetic non-leaf images were rejected; 25 object images were
wrongly accepted, mostly green-background animals, which is recorded as a
known weakness. The deployed application passes live checks on all routes
and APIs, and the model file is served at its exact trained size.

## V. Limitations

PlantVillage images have controlled backgrounds and lighting, so field
accuracy will be lower; a field-validation pilot with real phone
photographs is prepared but not yet executed, and no field accuracy is
claimed. The classifier is closed-set: wheat, rice, cotton and sugarcane
are unsupported. The severity indicator is an experimental discolouration
signal, not a clinical grade. Treatment guidance deliberately excludes
chemical dosage. Scout telemetry is simulated scenario data. Hands-free
email and WhatsApp automation require external provider credentials.

## VI. Conclusion

The platform demonstrates a complete, honest AI product: a self-trained
38-class model running on-device with measured performance and rejection
behaviour, bilingual verified guidance, authenticated full-stack storage,
weather-driven risk scoring, automation, and a robotic scouting simulation
that uses the real model for capture diagnosis. Future work prioritizes
field validation and retraining on field imagery, support for major
Pakistani field crops, lesion-localization heatmaps, and connection of the
scout simulation to physical hardware.

## References

[1] D. P. Hughes and M. Salathé, "An open access repository of images on
plant health to enable the development of mobile disease diagnostics,"
arXiv:1511.08060, 2015.

[2] S. P. Mohanty, D. P. Hughes and M. Salathé, "Using deep learning for
image-based plant disease detection," Frontiers in Plant Science, vol. 7,
p. 1419, 2016.

[3] M. Sandler, A. Howard, M. Zhu, A. Zhmoginov and L.-C. Chen,
"MobileNetV2: Inverted residuals and linear bottlenecks," in Proc. IEEE
CVPR, 2018, pp. 4510-4520.

[4] A. Ramcharan et al., "Deep learning for image-based cassava disease
detection," Frontiers in Plant Science, vol. 8, p. 1852, 2017.

[5] M. Mitchell et al., "Model cards for model reporting," in Proc. ACM
FAT*, 2019, pp. 220-229.

[6] T. Gebru et al., "Datasheets for datasets," Communications of the ACM,
vol. 64, no. 12, pp. 86-92, 2021.

[7] PlantVillage dataset, CC0-1.0, via Hugging Face
(geraldmc/plantvillage-full).

[8] Open-Meteo weather API, https://open-meteo.com.

Note: the product name is a working title; the final brand name is to be
chosen by the author.
